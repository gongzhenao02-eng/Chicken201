package campus;

import com.fasterxml.jackson.databind.*;
import jakarta.servlet.ServletContext;
import jakarta.servlet.http.*;
import jakarta.websocket.*;
import jakarta.websocket.server.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.GZIPInputStream;
import java.security.MessageDigest;
import org.slf4j.LoggerFactory;
import static campus.Store.*;

@RestController
@ConditionalOnWebApplication
@RequestMapping("/api/arcade")
class Arcade implements ApplicationRunner {
    record Pack(byte[] bytes,String hash,JsonNode data){}
    record Admission(long uid,String name,String user,HttpSession session,ArcadeMatch match,long expires){}
    final Map<String,Pack> packs=new LinkedHashMap<>();
    final Map<String,ArcadeMatch> rooms=new HashMap<>();
    final Map<String,Admission> passes=new HashMap<>();
    final Map<Long,Wire> peers=new HashMap<>();
    final ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor();
    final ObjectMapper json;
    final ServletContext context;
    final Store store;
    long frame;
    Arcade(Store store,ObjectMapper json,ServletContext context)throws Exception{
        this.store=store;this.json=json;this.context=context;
        for(String id:List.of("rush","hop","move","orbit")){
            try(var in=getClass().getResourceAsStream("/arcade/"+id+".gz")){
                byte[] bytes=Objects.requireNonNull(in).readAllBytes();
                String hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
                var data=json.readTree(new GZIPInputStream(new ByteArrayInputStream(bytes)));
                packs.put(id,new Pack(bytes,hash,data));
            }
        }
    }
    public void run(ApplicationArguments args)throws Exception{
        var sockets=(ServerContainer)context.getAttribute(ServerContainer.class.getName());
        if(sockets==null)return;
        sockets.addEndpoint(ServerEndpointConfig.Builder.create(Wire.class,"/api/arcade/ws")
            .configurator(new ServerEndpointConfig.Configurator(){
                public <T>T getEndpointInstance(Class<T> type){return type.cast(new Wire(Arcade.this));}
            }).build());
        timer.scheduleAtFixedRate(()->{
            try{pulse();}catch(Exception e){LoggerFactory.getLogger(Arcade.class).error("Arcade tick",e);}
        },0,50,TimeUnit.MILLISECONDS);
    }
    @jakarta.annotation.PreDestroy void shutdown(){timer.shutdownNow();}
    @GetMapping("/catalog")
    synchronized Map<String,Object> catalog(){
        List<Object> games=new ArrayList<>();
        packs.forEach((id,p)->{
            var item=json.createObjectNode();
            for(String key:List.of("id","title","seconds","min","tip","modes"))item.set(key,p.data.get(key));
            var levels=item.putArray("levels");
            p.data.get("scenes").forEach(l->levels.add(l.get("name").asText()));
            int edition=p.data.path("edition").asInt(1);
            item.put("bytes",p.bytes.length);item.put("hash",p.hash);item.put("version",edition);item.put("runtime",edition);
            item.put("online",peers.values().stream().filter(w->w.pass.match.game.equals(id)).count());
            games.add(item);
        });
        return Map.of("games",games,"rooms",rooms.values().stream().filter(r->!r.access.equals("private")&&!r.people.isEmpty()).map(ArcadeMatch::info).toList());
    }
    @GetMapping("/packs/{id}")
    ResponseEntity<byte[]> pack(@PathVariable String id){
        Pack p=packs.get(id);if(p==null)throw error(404,"未知游戏");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.APPLICATION_OCTET_STREAM).body(p.bytes);
    }
    @GetMapping("/rooms/{code}")
    synchronized Map<String,Object> room(@PathVariable String code,Authentication auth){
        store.login(store.who(auth));
        var r=rooms.get(code);if(r==null)throw error(404,"房间已关闭");return r.info();
    }
    @PostMapping("/ticket")
    synchronized Map<String,Object> ticket(Authentication auth,HttpServletRequest req,@RequestBody Map<String,Object> b){
        var user=store.who(auth);store.login(user);
        String code=field(b,"code",20,false);
        var match=rooms.get(code);
        if(code.isBlank()){
            String id=field(b,"game",12,true),access=field(b,"access",12,true);
            if(!packs.containsKey(id)||!Set.of("event","public","private").contains(access))throw error(400,"房间无效");
            if(access.equals("event"))store.developer(user);
            if(rooms.size()>1000)throw error(503,"房间繁忙");
            code=Pond.random().substring(0,12);
            match=new ArcadeMatch(code,packs.get(id).data,(int)number(b,"mode"),(int)number(b,"level"),access);
        }
        if(match==null)throw error(404,"房间不存在");
        if(!packs.get(match.game).hash.equals(b.get("hash")))throw error(409,"请更新版本");
        match.checkJoin(user.id());
        String name=(String)store.one("select nickname from account where id=?",user.id()).get("nickname");
        String key=Pond.random();
        passes.values().removeIf(a->a.uid==user.id());
        passes.put(key,new Admission(user.id(),name,auth.getName(),req.getSession(),match,System.currentTimeMillis()+15000));
        rooms.put(code,match);
        return Map.of("code",code,"ticket",key);
    }
    static class Wire extends Endpoint {
        final Arcade api;
        Session ws;
        Admission pass;
        ArcadeMatch.Player player;
        volatile boolean sending;
        int inputs;
        Wire(Arcade api){this.api=api;}
        public void onOpen(Session connection,EndpointConfig config){
            ws=connection;ws.setMaxTextMessageBufferSize(1024);ws.setMaxIdleTimeout(6500);ws.getAsyncRemote().setSendTimeout(2500);
            ws.addMessageHandler(String.class,(MessageHandler.Whole<String>)raw->{
                synchronized(api){
                    try{
                        if(++inputs>100)throw new IllegalArgumentException();
                        var b=api.json.readTree(raw);
                        if(pass==null)api.admit(this,b.path("ticket").asText());
                        else if(api.peers.get(pass.uid)==this){
                            if(b.path("op").asText().equals("leave")){api.drop(this,true);Pond.close(ws);}
                            else pass.match.input(player,b);
                        }
                    }catch(Exception e){Pond.close(ws);}
                }
            });
        }
        public void onClose(Session connection,CloseReason reason){api.drop(this,false);}
        public void onError(Session connection,Throwable error){api.drop(this,false);Pond.close(connection);}
    }
    boolean valid(Admission a){
        try{return Security.current(store.db,a.session,a.user);}catch(Exception e){return false;}
    }
    void admit(Wire w,String key){
        var a=passes.remove(key);
        if(a==null||a.expires<System.currentTimeMillis()||!valid(a))throw error(401,"需要登录");
        a.match.checkJoin(a.uid);
        for(ArcadeMatch r:rooms.values())if(r!=a.match&&r.people.containsKey(a.uid))r.detach(r.people.get(a.uid),true);
        var old=peers.remove(a.uid);
        if(old!=null)Pond.close(old.ws);
        w.pass=a;w.player=a.match.join(a.uid,a.name);
        w.ws.setMaxIdleTimeout(30000);peers.put(a.uid,w);
    }
    synchronized void drop(Wire w,boolean leave){
        if(w.pass!=null&&peers.remove(w.pass.uid,w))w.pass.match.detach(w.player,leave);
    }
    synchronized void pulse(){
        long now=System.currentTimeMillis();frame++;
        if(frame%20==0){
            passes.values().removeIf(a->a.expires<now);
            for(var r:rooms.values())for(var p:new ArrayList<>(r.people.values()))if(!p.online()&&p.offlineUntil<=now)r.detach(p,true);
            rooms.values().removeIf(r->r.people.isEmpty()&&passes.values().stream().noneMatch(a->a.match==r));
        }
        for(var r:rooms.values())r.tick();
        for(Wire w:new ArrayList<>(peers.values())){
            try{
                if(frame%20==0)w.inputs=0;
                if((frame+w.pass.uid)%100==0&&!valid(w.pass)){drop(w,true);Pond.close(w.ws);continue;}
                if(w.sending||!w.ws.isOpen()||!w.pass.match.playing()&&frame%4!=0)continue;
                var state=w.pass.match.view(w.player);
                String data=json.writeValueAsString(state);
                w.sending=true;
                w.ws.getAsyncRemote().sendText(data,r->{w.sending=false;if(!r.isOK())Pond.close(w.ws);});
            }catch(Exception e){drop(w,false);Pond.close(w.ws);}
        }
    }
}
