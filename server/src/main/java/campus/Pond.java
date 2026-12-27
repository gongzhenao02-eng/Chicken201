package campus;
import com.fasterxml.jackson.databind.*;
import jakarta.servlet.ServletContext;
import jakarta.servlet.http.*;
import jakarta.websocket.*;
import jakarta.websocket.server.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import static campus.Store.*;

/** Volatile invitation rooms. One process, no position table, no user supplied coordinates. */
@RestController
@ConditionalOnWebApplication
@RequestMapping("/api/pond")
class Pond implements ApplicationRunner {
    private final Store store;
    private final ServletContext servlet;
    private final ObjectMapper mapper;
    @Value("${campus.pond.enabled:true}") boolean enabled;
    final Map<String,Permit> grants=new HashMap<>();
    final Map<String,Long> rooms=new HashMap<>();
    final Map<Long,Peer> live=new HashMap<>();
    final Map<String,byte[]> grids=new HashMap<>();
    final Map<String,JsonNode> doors=new HashMap<>(),meetingDoors=new HashMap<>();
    // In-game social spaces only. Restrict new scenes by default regardless of physical access.
    static final Set<String> VISIBLE=Set.of("campus","library","community-center-e","community-center-w",
        "academic-building","innovation-building","sports-complex","visitor-center","water-pavilion");
    final ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor();
    Academic ab;
    byte[] meetingGrid;
    // Event rooms have no invitation code. Expire the single recovery point on a
    // short clock. It is process-local, valid for one account, session and event.
    record Recovery(long event,String session,String scene,double x,double y,double floor,String lock,String door,int level,long expires){}
    final Map<Long,Recovery> recoveries=new HashMap<>();
    final Map<Long,String> meetings=new HashMap<>();
    JsonNode world;
    String revision;
    long tick;
    Pond(Store s,ServletContext ctx,ObjectMapper m){store=s;servlet=ctx;mapper=m;}
    public void run(ApplicationArguments args)throws Exception{
        var container=(ServerContainer)servlet.getAttribute(ServerContainer.class.getName());
        try(var in=getClass().getResourceAsStream("/geometry/pond.json")){
            if(!enabled||container==null||in==null){enabled=false;return;}
            world=mapper.readTree(in);
        }
        ab=new Academic(mapper);
        revision=world.path("contentRevision").asText();
        for(var d:world.path("doors"))doors.put(d.path("id").asText(),d);
        for(var scene:world.path("scenes").properties()){
            try(var in=getClass().getResourceAsStream("/geometry/"+scene.getKey()+".stand")){
                grids.put(scene.getKey(),in.readAllBytes());
            }
        }
        // v1 keeps its original mask. Follow the exact outdoor mask of the
        // bundled Web client for v2, before optional solo terrain extensions.
        try(var in=getClass().getResourceAsStream("/static/native/pack/campus.stand")){
            meetingGrid=in==null?grids.get("campus"):in.readAllBytes();
            if(meetingGrid.length!=grids.get("campus").length)throw new IOException("Incompatible outdoor mask");
        }
        // AB's photo-aligned entrances moved with the Web map. Match those
        // gates for event rooms only. v1 keeps the legacy geometry above.
        meetingDoors.putAll(doors);
        try(var in=getClass().getResourceAsStream("/static/native/pack/campus.json")){
            if(in!=null){
                var pack=mapper.readTree(in);
                if(!revision.equals(pack.path("contentRevision").asText()))throw new IOException("Incompatible Web map");
                var pending=new HashSet<>(ab.doors);
                for(var d:pack.required("doors")){
                    String id=d.path("id").asText();
                    if(!ab.doors.contains(id))continue;
                    var base=doors.get(id);
                    if(!pending.remove(id)||base==null||!Academic.SCENE.equals(d.path("scene").asText()))
                        throw new IOException("Unexpected Web AB door: "+id);
                    for(String key:List.of("dx","dy","width"))
                        if(d.required(key).asDouble(Double.NaN)!=base.required(key).asDouble())throw new IOException("Incompatible AB door: "+id);
                    for(String key:List.of("trigger","outside")){
                        var point=d.required(key);
                        if(!Double.isFinite(point.required("x").asDouble(Double.NaN))||!Double.isFinite(point.required("y").asDouble(Double.NaN)))
                            throw new IOException("Invalid AB coordinates: "+id);
                    }
                    var gate=(com.fasterxml.jackson.databind.node.ObjectNode)base.deepCopy();
                    gate.set("trigger",d.get("trigger"));
                    gate.set("outside",d.get("outside"));
                    meetingDoors.put(id,gate);
                }
                if(!pending.isEmpty())throw new IOException("Missing Web AB doors: "+pending);
            }
        }
        container.addEndpoint(ServerEndpointConfig.Builder.create(Wire.class,"/api/pond/ws")
          .configurator(new ServerEndpointConfig.Configurator(){
            public <T>T getEndpointInstance(Class<T> type){return type.cast(new Wire(Pond.this));}
          }).build());
        timer.scheduleAtFixedRate(this::pulse,50,50,TimeUnit.MILLISECONDS);
    }
    @jakarta.annotation.PreDestroy void shutdown(){timer.shutdownNow();}
    record Permit(long uid,String user,String alias,String room,long channel,long event,HttpSession session,long until){}
    static String random(){return UUID.randomUUID().toString().replace("-","");}
    @PostMapping("/ticket")
    synchronized Map<String,Object> ticket(Authentication auth,HttpServletRequest req,@RequestBody Map<String,Object>b){
        if(!enabled)throw error(503,"Unavailable");
        var p=store.who(auth);store.login(p);
        long protocol=number(b,"protocolVersion");
        if(!revision.equals(b.get("worldRevision"))||protocol!=1&&protocol!=2)throw error(409,"Version");
        long event=0,channel;
        String code;
        if(protocol==2){
            if(!ab.revision.equals(b.get("abRevision")))throw error(409,"请刷新以更新教学楼模型");
            event=number(b,"eventId");
            channel=Meet.eligibleChannel(store,p.id(),event);
            code=meetings.computeIfAbsent(event,key->random());
        }else{
            code=field(b,"invite",32,false);
            channel=code.isEmpty()?number(b,"channel"):rooms.getOrDefault(code,-1L);
        }
        var a=store.channel(channel,p,false);
        store.active(a);
        if(!a.member()||a.removed()||a.muted())throw error(403,"Members only");
        if(code.isEmpty())code=random().substring(0,12);
        long uid=p.id();
        grants.values().removeIf(x->x.uid==uid);
        String key=random(),name=(String)store.one("select nickname from account where id=?",uid).get("nickname");
        if(name.codePointCount(0,name.length())>12)name=name.substring(0,name.offsetByCodePoints(0,12));
        grants.put(key,new Permit(uid,auth.getName(),name,code,channel,event,req.getSession(),System.currentTimeMillis()+15000));
        if(event==0)rooms.put(code,channel);
        return Map.of("ticket",key,"roomId",code,"protocolVersion",protocol,"worldRevision",revision);
    }
    public static class Wire extends Endpoint {
        final Pond pond;
        Peer peer;
        Wire(Pond p){pond=p;}
        public void onOpen(Session ws,EndpointConfig config){
            ws.setMaxIdleTimeout(5000);ws.setMaxTextMessageBufferSize(640);
            ws.getAsyncRemote().setSendTimeout(1200);
            ws.addMessageHandler(String.class,(MessageHandler.Whole<String>)msg->{
                synchronized(pond){
                    try{
                        var b=pond.mapper.readTree(msg);
                        if(peer==null)peer=pond.consume(ws,b.path("ticket").asText());
                        else peer.input(b);
                    }catch(Exception ex){close(ws);}
                }
            });
        }
        public void onClose(Session ws,CloseReason why){synchronized(pond){if(peer!=null&&pond.live.remove(peer.p.uid,peer))peer.remember();}}
        public void onError(Session ws,Throwable t){close(ws);}
    }
    static void close(Session ws){try{if(ws.isOpen())ws.close();}catch(Exception ignored){}}
    Peer consume(Session ws,String key){
        Permit p=grants.remove(key);
        if(p==null||p.until<System.currentTimeMillis()||live.values().stream().filter(x->x.p.room.equals(p.room)&&x.p.uid!=p.uid).count()>=30)throw new IllegalArgumentException();
        if(p.event!=0)ws.setMaxIdleTimeout(20000);
        var peer=new Peer(p,ws);
        peer.permissions();
        var old=live.put(p.uid,peer);
        if(old!=null){old.remember();close(old.ws);}
        var r=recoveries.remove(p.uid);
        if(r!=null&&r.expires>System.currentTimeMillis()&&p.event==r.event&&p.session.getId().equals(r.session)){
            peer.x=r.x;peer.y=r.y;peer.scene=r.scene;peer.level=r.level;
            peer.travel.height=peer.travel.floor=r.floor;peer.lock=r.lock;peer.lastDoor=r.door;
        }
        return peer;
    }
    boolean stand(String scene,double x,double y,boolean detailed){
        var m=world.path("scenes").path(scene);
        int w=m.path("w").asInt(),h=m.path("h").asInt();
        if(x<0||y<0||x>w-1||y>h-1)return false;
        if(scene.equals("campus")&&(x>world.path("bounds").get(0).asDouble()||y>world.path("bounds").get(1).asDouble()))return false;
        int i=(int)Math.round(y)*w+(int)Math.round(x);
        byte[] grid=detailed&&scene.equals("campus")?meetingGrid:grids.get(scene);
        return (grid[i>>3]&(1<<(i&7)))!=0;
    }
    record Frame(long seq,double dx,double dy,boolean run,boolean stroll,int action){}
    class Peer {
        final Permit p;
        final Session ws;
        final String epoch=random(),id=random().substring(0,12);
        final Queue<Frame> queue=new ArrayDeque<>();
        Set<Long> blocked=Set.of();
        Map<String,Object> sent=new HashMap<>();
        String scene="campus",lock="",lastDoor="",point="";
        long ack,seq,last=tick,wave=-100,share=-100,version;
        int burst,level;
        final Travel travel=new Travel(world);
        volatile boolean busy;
        double x=world.path("spawn").path("x").asDouble(),y=world.path("spawn").path("y").asDouble();
        Peer(Permit grant,Session s){p=grant;ws=s;}
        boolean clear(String scene,double x,double y){return stand(scene,x,y,p.event!=0);}
        boolean indoor(){return p.event!=0&&Academic.SCENE.equals(scene);}
        void remember(){
            if(p.event==0)return;
            try{recoveries.put(p.uid,new Recovery(p.event,p.session.getId(),scene,x,y,travel.floor,lock,lastDoor,level,System.currentTimeMillis()+90000));}
            catch(IllegalStateException ignored){}
        }
        void permissions(){
            if(p.event!=0&&Meet.eligibleChannel(store,p.uid,p.event)!=p.channel)throw new IllegalStateException();
            if(!Security.current(store.db,p.session,p.user)||store.db.queryForObject("""
              select count(*) from member m join channel c on c.id=m.channel_id where m.channel_id=? and m.account_id=?
              and not c.archived and not m.removed and (m.muted_until is null or m.muted_until<=current_timestamp)
              """,Integer.class,p.channel,p.uid)!=1)throw new IllegalStateException();
            blocked=new HashSet<>(store.db.queryForList("select other_id from blocked where account_id=?",Long.class,p.uid));
        }
        void input(JsonNode b){
            if(!epoch.equals(b.path("epoch").asText()))return;
            if(++burst>40||!b.path("seq").canConvertToLong()||b.size()>9)throw new IllegalArgumentException();
            long n=b.path("seq").asLong();
            if(n<=seq)return;
            if(n!=seq+1)throw new IllegalArgumentException();
            // Never accelerate to repay old input. The next snapshot acknowledges skipped frames.
            if(queue.size()>=12)while(queue.size()>2)ack=queue.remove().seq;
            double u=b.path("x").asDouble(),v=b.path("y").asDouble(),len=Math.max(1,Math.hypot(u,v));
            if(!Double.isFinite(len)||Math.abs(u)>1||Math.abs(v)>1)throw new IllegalArgumentException();
            last=tick;seq=n;
            if(b.path("wave").asBoolean()&&tick-wave>=45)wave=tick;
            String k=b.path("point").asText("");
            if(tick-share>=50&&world.path("targets").has(k)){point=k;share=tick;}
            var action=b.path("act");
            if(!action.isMissingNode()&&(!action.isIntegralNumber()||!action.canConvertToInt()||
                action.intValue()<0||action.intValue()>7))throw new IllegalArgumentException();
            queue.add(new Frame(n,u/len,v/len,b.path("run").asBoolean(),b.path("stroll").asBoolean(),action.asInt()));
        }
        void step(){
            Frame f=queue.poll();if(f==null)return;
            ack=f.seq;
            for(int frame=0;frame<3;frame++){
                travel.academic=indoor();
                travel.advance(f.dx,f.dy,f.run,frame==0?f.action:0,f.stroll);
                double startX=x,startY=y;
                if(move()){travel.reset();break;}
                travel.resolve(x-startX,y-startY,x,y,scene);
            }
        }
        Academic.Point here(){return ab.sample((x-512)/travel.scale,(512-y)/travel.scale,travel.floor);}
        boolean moveAB(){
            double dx=travel.vx/travel.hz,dy=-travel.vz/travel.hz;
            var from=here();
            if(from==null)throw new IllegalStateException();
            var to=ab.move(from,dx,dy);
            for(String k:ab.doors){
                var door=meetingDoors.get(k);
                double sign=door.path("dx").asDouble();
                var gate=ab.gate(sign);
                double a=gate.get(0).asDouble(),b=gate.get(1).asDouble();
                if(k.equals(lock)){
                    if(Math.hypot(from.x()-a,from.y()-b)<=1.13)continue;
                    lock="";
                }
                if(from.k()!=0||Math.abs(to.y()-b)>1.27||sign*dx<=0||(to.x()-a)*sign<0)continue;
                var out=door.get("outside");
                double u=out.get("x").asDouble(),v=out.get("y").asDouble();
                if(!clear("campus",u,v))continue;
                x=u;y=v;scene="campus";level=0;lastDoor=lock=k;return true;
            }
            x=512+travel.scale*to.x();y=512-travel.scale*to.y();level=to.k();travel.floor=to.z();
            if(travel.vertical==0||travel.height<to.z()){travel.height=to.z();if(travel.vertical<0)travel.vertical=0;}
            return false;
        }
        private boolean move(){
            if(travel.vx==0&&travel.vz==0)return false;
            if(indoor())return moveAB();
            var m=world.path("motion");
            double scale=travel.scale/travel.hz;
            int sub=(int)Math.ceil(Math.hypot(travel.vx,travel.vz)*scale/m.path("substep").asDouble());
            double dx=travel.vx*scale/sub,dy=travel.vz*scale/sub;
            boolean outer=scene.equals("campus");
            for(int i=0;i<sub;i++){
                for(var ref:world.path("scenes").path(scene).path("doors")){
                    String k=ref.asText();var d=(p.event==0?doors:meetingDoors).get(k);var pos=d.path(outer?"trigger":"inside");
                    double u=x-pos.path("x").asDouble(),v=y-pos.path("y").asDouble();
                    if(k.equals(lock)){if(Math.hypot(u,v)<m.path("release").asDouble())continue;lock="";}
                    if(Math.abs(u)>5||Math.abs(v)>5)continue;
                    double a=d.path("dx").asDouble(),b=d.path("dy").asDouble(),sign=outer?1:-1;
                    double start=(u*a+v*b)*sign,delta=(dx*a+dy*b)*sign,plane=-m.path("plane").asDouble();
                    if(start<=plane||start+delta>plane||delta>=0)continue;
                    double t=(plane-start)/delta;
                    if(Math.abs((u+dx*t)*b-(v+dy*t)*a)>d.path("width").asDouble()/2||!clear(scene,x+t*dx,y+t*dy))continue;
                    var dest=d.path(outer?"inside":"outside");String to=outer?d.path("scene").asText():"campus";
                    double tx=dest.path("x").asDouble(),ty=dest.path("y").asDouble();
                    if(p.event!=0&&Academic.SCENE.equals(to)){
                        var gate=ab.gate(a);double gx=gate.get(0).asDouble()-a*1.57,gy=gate.get(1).asDouble();
                        if(ab.sample(gx,gy,0)==null)throw new IllegalStateException();
                        x=512+travel.scale*gx;y=512-travel.scale*gy;scene=to;lastDoor=lock=k;level=0;return true;
                    }
                    if(clear(to,tx,ty)){scene=to;x=tx;y=ty;lastDoor=lock=k;return true;}
                }
                if(clear(scene,x+dx,y)&&travel.canStep(x+dx,y,scene))x+=dx;
                if(clear(scene,x,y+dy)&&travel.canStep(x,y+dy,scene))y+=dy;
            }
            return false;
        }
        Map<String,Object> state(){
            Map<String,Object> state=Map.of("id",id,"x",x,"y",y,"sceneId",scene,"lock",lock,"lastDoor",lastDoor,"name",p.alias,"wave",tick-wave<22,"point",tick-share<160?point:"","travel",travel.state());
            if(p.event==0)return state;
            var out=new HashMap<>(state);
            out.put("level",level);
            return out;
        }
        void send()throws IOException{
            if(busy)return;
            var next=new HashMap<String,Object>();var diff=new ArrayList<Object>();
            for(var other:live.values()){
                if(!VISIBLE.contains(scene)||other==this||other.level!=level||!other.p.room.equals(p.room)||!scene.equals(other.scene)||Math.hypot(x-other.x,y-other.y)>220||
                   blocked.contains(other.p.uid)||other.blocked.contains(p.uid)||tick-other.last>36)continue;
                var state=other.state();next.put(other.id,state);
                if(!state.equals(sent.get(other.id)))diff.add(state);
            }
            Set<String> gone=new HashSet<>(sent.keySet());gone.removeAll(next.keySet());
            var packet=new HashMap<String,Object>();
            if(version++==0){packet.put("roomId",p.room);packet.put("worldRevision",revision);packet.put("protocolVersion",p.event==0?1:2);if(p.event!=0)packet.put("abRevision",ab.revision);}
            packet.put("epoch",epoch);packet.put("serverTick",tick);packet.put("seq",ack);packet.put("self",state());
            packet.put("upsert",diff);packet.put("gone",gone);
            String text=mapper.writeValueAsString(packet);
            sent=next;busy=true;
            ws.getAsyncRemote().sendText(text,result->{busy=false;if(!result.isOK())close(ws);});
        }
    }
    synchronized boolean at(long uid,long eid,String stop){
        var peer=live.get(uid);
        return peer!=null&&peer.p.event==eid&&tick-peer.last<36&&peer.indoor()&&ab.near(peer.here(),stop);
    }
    synchronized void pulse(){
        tick++;
        grants.values().removeIf(p->p.until<System.currentTimeMillis());
        for(var peer:List.copyOf(live.values())){
            try{
                if(!peer.ws.isOpen()||tick-peer.last>(peer.p.event==0?70:380)){peer.remember();throw new IllegalStateException();}
                if(tick%20==0)peer.burst=0;
                if(tick%5==0)peer.permissions();
                peer.step();
            }catch(Exception e){live.remove(peer.p.uid,peer);close(peer.ws);}
        }
        if(tick%2==0)for(var peer:List.copyOf(live.values()))try{peer.send();}catch(Exception e){close(peer.ws);}
        if(tick%20==0){
            recoveries.values().removeIf(r->r.expires<System.currentTimeMillis());
            meetings.entrySet().removeIf(e->live.values().stream().noneMatch(a->a.p.event==e.getKey())&&grants.values().stream().noneMatch(a->a.event==e.getKey())&&recoveries.values().stream().noneMatch(a->a.event==e.getKey()));
        }
        if(tick%20==0)rooms.keySet().removeIf(k->live.values().stream().noneMatch(a->a.p.room.equals(k))&&grants.values().stream().noneMatch(a->a.room.equals(k)));
    }
}
