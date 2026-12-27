package campus;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.*;
import static java.lang.Math.*;
import static campus.Store.error;

/** One authoritative 20 Hz match. Only Arcade's monitor advances state. */
final class ArcadeMatch {
    static final int HZ=20;
    static double q(double d){return round(d*1000)/1000.;}
    static double clamp(double x,double bound){return Double.isFinite(x)?max(-bound,min(bound,x)):0;}
    static class Player {
        final long id;
        final String name;
        double x,y,z,dx,dz,vy,sx,sz,tx,tz,facing;
        int slot,team,score,step,streak,charge,air,cool,down,guard,check,finished,meetingUses;
        // Rush simulation uses metres, seconds and radians. Other games retain walk().
        double vx,vz,spin,axis,contactSpeed,travel,shoveX,shoveZ;
        int bumpGuard,brace,progress,respawns,node;
        boolean onBar;
        int clearedAt=-100,clearedBar;
        long loops;
        double imbalance;
        RushBody body;
        int coyote,jumpBuffer,hitAt,landAt;
        boolean planted,rebounced;
        int lastAction=-20,lastMessage=-60,lastInput;
        long offlineUntil,vote=-1;
        boolean ready,waiting,out,bad,run,pressed,success,perfect,practice;
        String effect="";
        int fx;
        int task=-1,stage,started;
        int berth,nextBerth;
        long slideOn;
        double headX,headZ,headY,hopX,hopZ,hopVX,hopVZ,prevX,prevY,prevZ,contact,landSpeed;
        double rock,rockV,swayV,slideArc,slideDrive;
        int launchTick,contactMask;
        double bank,accel,sway;
        Player(long id,String name){this.id=id;this.name=name;}
        boolean online(){return offlineUntil==0;}
        boolean active(){return online()&&!waiting&&!out&&finished==0;}
        void stop(){dx=dz=0;pressed=run=false;charge=jumpBuffer=0;}
        void reset(){
            stop();vx=vz=travel=bank=accel=0;y=vy=air=cool=down=check=finished=fx=0;guard=25;vote=-1;
            effect="";practice=false;task=-1;stage=0;
        }
        double dist(double a,double b){return hypot(x-a,z-b);}
        void flash(String msg){effect=msg;fx=22;}
    }
    final JsonNode pack;
    final String code,game,access;
    final int mode,first;
    final Map<Long,Player> people=new LinkedHashMap<>();
    final List<Object[]> props=new ArrayList<>();
    final List<String> chat=new ArrayList<>();
    final Random rng=new Random();
    long host;
    int clock,elapsed,level,round,limit,meetingLeft;
    String phase="lobby",result="",notice="";
    String matchId="";
    int noticeUntil;
    final Hop hop=new Hop();
    final Rush rush=new Rush();
    final Move move=new Move();
    final Orbit orbit=new Orbit();
    ArcadeMatch(String code,JsonNode pack,int mode,int level,String access){
        this.code=code;this.pack=pack;game=pack.path("id").asText();
        this.mode=mode;first=this.level=level;this.access=access;
        if(!pack.path("modes").has(mode)||!pack.path("scenes").has(level))throw error(400,"模式或关卡不存在");
        if(game.equals("hop"))hop.begin();
        if(game.equals("orbit"))orbit.indexDeck();
        if(game.equals("rush")){rush.configure();rush.radius=11;rush.course();}
    }
    int minPlayers(){
        if(game.equals("rush")&&mode==1)return 8;
        if(game.equals("hop")&&mode!=0)return 2;
        return pack.path("min").asInt();
    }
    int capacity(){return game.equals("hop")&&mode==0?1:game.equals("hop")&&mode==1?2:16;}
    boolean playing(){return phase.equals("play")||phase.equals("meeting");}
    void checkJoin(long uid){
        if(people.containsKey(uid))return;
        if(people.size()>=capacity())throw error(409,"房间已满");
        if(playing()&&access.equals("event"))throw error(409,"活动已开赛");
    }
    Player join(long uid,String name){
        checkJoin(uid);
        Player p=people.get(uid);
        if(p!=null){p.offlineUntil=0;if(host==0)host=uid;return p;}
        p=new Player(uid,name);
        boolean[] used=new boolean[16];
        for(Player other:people.values())used[other.slot]=true;
        while(used[p.slot])p.slot++;
        p.team=p.slot%2;
        if(game.equals("rush"))rush.spawn(p);
        if(game.equals("move"))move.spawn(p);
        people.put(uid,p);
        if(host==0)host=uid;
        if(playing()){
            p.waiting=true;
            if(game.equals("rush")&&mode!=1){p.waiting=false;p.practice=true;rush.spawn(p);}
            if(game.equals("move"))move.late(p);
        }
        return p;
    }
    void detach(Player p,boolean leave){
        if(people.get(p.id)!=p)return;
        p.stop();p.offlineUntil=System.currentTimeMillis()+30000;
        if(game.equals("move"))move.release(p,true);
        if(game.equals("hop")&&mode==3){
            p.air=0;p.y=0;
            hop.place(p,p.berth);
        }
        if(leave)people.remove(p.id);
        if(host==p.id)host=people.values().stream().filter(Player::online).map(v->v.id).findFirst().orElse(0L);
        if(playing()&&game.equals("orbit"))orbit.disconnected(p,leave);
    }
    void announce(String message){notice=message;noticeUntil=clock+58;}
    void finish(String message){
        if(!playing())return;
        result=message;phase="result";
        for(Player p:people.values()){p.stop();p.ready=false;}
    }
    void ranked(){
        var best=people.values().stream().filter(p->!p.waiting&&!p.practice).max(Comparator.comparingInt(p->p.score));
        int score=best.map(p->p.score).orElse(0);
        finish(String.join("、",people.values().stream().filter(p->!p.waiting&&!p.practice&&p.score==score).map(p->p.name).toList())+" · "+score+" 分");
    }
    void start(){
        if(playing())return;
        if(people.size()<minPlayers()||people.values().stream().anyMatch(p->!p.online()||!p.ready&&p.id!=host)){
            announce("人数不足或还有队友未准备");return;
        }
        phase="play";level=first;elapsed=round=meetingLeft=0;noticeUntil=0;
        result="";matchId=UUID.randomUUID().toString();chat.clear();props.clear();limit=pack.get("seconds").asInt()*HZ;
        int n=0;
        for(Player p:people.values()){
            p.reset();p.score=p.step=p.streak=p.meetingUses=0;p.out=p.bad=p.waiting=false;
            p.team=n++%2;p.x=p.z=p.facing=0;
        }
        switch(game){
            case "hop"->hop.begin();
            case "rush"->rush.begin();
            case "orbit"->orbit.begin();
            case "move"->move.begin();
        }
    }
    void input(Player p,JsonNode b){
        String op=b.path("op").asText();
        if(op.equals("ready")&&!playing()){p.ready=!p.ready;return;}
        if(op.equals("start")&&host==p.id){start();return;}
        if(phase.equals("meeting")){orbit.discuss(p,b,op);return;}
        if(!phase.equals("play")||!p.active())return;
        if(op.equals("input")){
            p.dx=clamp(b.path("x").asDouble(),1);p.dz=clamp(b.path("z").asDouble(),1);
            p.run=b.path("run").asBoolean();p.lastInput=clock;return;
        }
        if(game.equals("hop")){hop.action(p,op);return;}
        if(clock-p.lastAction<3)return;
        p.lastAction=clock;
        if(game.equals("rush"))rush.action(p,op);
        if(game.equals("move")){
            if(op.equals("use"))move.grab(p);
            if(op.equals("dive"))move.rotate(p);
        }
        if(game.equals("orbit"))orbit.action(p,op);
    }
    void tick(){
        clock++;
        if(phase.equals("meeting")){if(--meetingLeft<=0)orbit.countVotes();return;}
        if(!phase.equals("play"))return;
        elapsed++;props.clear();
        for(Player p:people.values()){
            if(p.fx>0)p.fx--;
            if(!p.active())continue;
            if(p.cool>0)p.cool--;
            if(p.guard>0)p.guard--;
            if(p.down>0&&p.body==null)p.down--;
            if(p.bumpGuard>0)p.bumpGuard--;
            if(p.brace>0)p.brace--;
            p.imbalance*=p.planted?.81:.94;
            double damping=p.brace>0?.86:.64;
            p.shoveX*=damping;p.shoveZ*=damping;
            if(clock-p.lastInput>8){p.dx=p.dz=0;p.run=false;}
        }
        switch(game){
            case "hop"->hop.tick();
            case "rush"->rush.tick();
            case "move"->move.tick();
            case "orbit"->orbit.tick();
        }
    }
    void prop(String key,String kind,double x,double y,double z,double w,double h,double d,double yaw,double roll){
        props.add(new Object[]{key,kind,q(x),q(y),q(z),q(w),q(h),q(d),q(yaw),q(roll)});
    }
    boolean blocked(double x,double z,double rx,double rz){
        for(JsonNode a:pack.path("scenes").path(level).path("walls"))
            if(abs(x-a.get(0).asDouble())<rx+a.get(2).asDouble()/2&&abs(z-a.get(1).asDouble())<rz+a.get(3).asDouble()/2)return true;
        return false;
    }
    void walk(Player p,double speed,boolean walls){
        double k=speed/HZ/max(1,hypot(p.dx,p.dz));
        if(p.dx!=0||p.dz!=0)p.facing=atan2(-p.dx,-p.dz);
        if(!walls||!blocked(p.x+p.dx*k,p.z,.3,.3))p.x+=p.dx*k;
        if(!walls||!blocked(p.x,p.z+p.dz*k,.3,.3))p.z+=p.dz*k;
    }
    Map<String,Object> info(){
        return Map.of("code",code,"game",game,"access",access,"phase",phase,"count",people.size(),
            "max",capacity(),"min",minPlayers(),"level",level,"mode",mode);
    }
    Map<String,Object> view(Player me){
        boolean secret=game.equals("orbit")&&playing();
        boolean hidden=me.waiting&&secret;
        var m=new LinkedHashMap<String,Object>(info());
        m.put("uid",me.id);m.put("host",host);m.put("tick",clock);m.put("round",round+1);
        m.put("left",phase.equals("meeting")?(meetingLeft+19)/20:limit==0?-1:max(0,(limit-elapsed+19)/20));
        m.put("notice",clock<noticeUntil&&!hidden&&(!secret||!me.out)?notice:"");m.put("result",result);
        if(phase.equals("result"))m.put("matchId",matchId);
        var rows=new ArrayList<Map<String,Object>>();
        for(Player p:people.values()){
            var row=new LinkedHashMap<String,Object>();
            row.put("id",p.id);row.put("name",p.name);row.put("slot",p.slot);row.put("online",p.online());
            row.put("ready",p.ready);row.put("waiting",p.waiting);row.put("team",p.team);
            row.put("out",p.out&&(!secret||p==me||!hidden&&!me.out&&!orbit.bodies.contains(p)));
            row.put("score",secret?0:p.score);row.put("practice",p.practice);row.put("finish",p.finished);
            if(game.equals("orbit")&&phase.equals("result"))row.put("bad",p.bad);
            boolean visible=!p.waiting&&!hidden&&(!secret||p==me||!me.out&&orbit.visible(me,p));
            if(visible){
                row.put("x",q(p.x));row.put("y",q(p.y));row.put("z",q(p.z));row.put("yaw",q(p.facing));
                row.put("pose",p.down>0?"down":p.air>0||p.y>.2?"jump":p.charge>0?"charge":move.held(p)!=null?"carry":hypot(p.dx,p.dz)>.1?"run":"idle");
                if(game.equals("orbit")){
                    row.put("travel",q(p.travel));row.put("speed",q(hypot(p.vx,p.vz)));
                    row.put("bank",q(p.bank));row.put("accel",q(p.accel));
                    row.put("pose",hypot(p.vx,p.vz)>.14?"run":"idle");
                }
                if(game.equals("hop")){
                    row.put("charge",p.charge);row.put("streak",p.streak);
                    if(p.jumpBuffer>0)row.put("queued",true);
                    row.put("air",p.air);
                    if(p.contact>.015)row.put("contact",q(p.contact));
                    if(abs(p.sway)>.012)row.put("sway",q(p.sway));
                    if(abs(p.rock)>.012)row.put("rock",q(p.rock));
                    if(p.landAt>0&&clock-p.landAt<10)row.put("landSpeed",q(p.landSpeed));
                    if(p.slideOn>0&&p.air>0){
                        row.put("glance",true);row.put("support",p.slideOn);
                        if(p.air<=8){
                            row.put("slide",q((8-p.air)/8.));
                            row.put("roll",copySign(1,(p.tx-p.headX)*cos(p.facing)-(p.tz-p.headZ)*sin(p.facing)));
                        }
                    }
                    if(p.slideOn==-1&&p.air>0)row.put("released",true);
                    if(p.landAt>0&&clock-p.landAt<10)row.put("land",p.landAt);
                }
                if(game.equals("rush")){
                    row.put("vy",q(p.vy));
                    row.put("dive",p.air);
                    row.put("down",p.down);
                    row.put("sprint",p.run);
                    row.put("pose",p.down>0?"down":p.air>0||!p.planted?"jump":hypot(p.vx,p.vz)>.28?"run":"idle");
                    row.put("travel",q(p.travel));
                    row.put("speed",q(hypot(p.vx,p.vz)));
                    row.put("ground",p.planted);
                    if(rush.circuit!=null){
                        row.put("node",p.node);row.put("meters",q(rush.circuit.distance(p)));
                        row.put("surface",q(rush.circuit.floor(p,p.x,p.z)));
                    }
                    if(p.onBar)row.put("onBar",true);
                    if(p.respawns>0)row.put("respawns",p.respawns);
                    if(p.body!=null){
                        row.put("hit",p.hitAt);row.put("rag",p.body.snapshot());
                        row.put("rise",p.body.rise);
                        if(p.body.rise>0){row.put("braceSide",p.body.fold);row.put("braceLead",p.body.lead);}
                    }else if(abs(p.shoveX)+abs(p.shoveZ)>.015){
                        row.put("pushX",q(p.shoveX));row.put("pushZ",q(p.shoveZ));
                    }
                    if(p.landAt>0&&clock-p.landAt<7){
                        row.put("land",p.landAt);row.put("impact",q(p.contactSpeed));
                    }
                }
                row.put("fx",p.fx>0&&(!secret||p==me)?p.effect:"");
            }
            rows.add(row);
        }
        m.put("players",rows);
        m.put("props",game.equals("hop")?hop.near(me):props);
        if(game.equals("rush")){
            m.put("check",me.check);
            if(level==10)m.put("loops",Long.bitCount(me.loops));
            if(rush.circuit!=null){
                var marked=new ArrayList<Object[]>(props);
                for(int i=5;i<=35;i+=5){
                    var r=rush.circuit.road[i];
                    String style=i<=me.check?"saved":"checkpoint";
                    marked.add(new Object[]{style+i,style,q(r.x),q(r.y),q(r.z),r.w,1.,1.,q(r.yaw),0.});
                }
                m.put("props",marked);
                m.put("bearing",q(rush.circuit.bearing(me)));
            }else if(level!=5){
                var marked=new ArrayList<Object[]>(props.size()+8);
                for(Object[] o:props){
                    double ahead=me.z-(double)o[4];
                    if(level<9||ahead>=-22&&ahead<=96)marked.add(o);
                }
                for(int i=5;i<=rush.tiles;i+=5){
                    String style=i<=me.check?"saved":"checkpoint";
                    marked.add(new Object[]{style+i,style,rush.center(i),0.,-6.*i,rush.width(i),1.,1.,0.,0.});
                }
                m.put("props",marked);
            }
            m.put("courseTick",elapsed);
            m.put("cool",me.cool);
            m.put("span",rush.span);
            m.put("gates",rush.tiles/5);
            if(level>=9&&rush.circuit==null){
                int next=(int)floor((-me.z+10)/30);
                if(rush.fork(next*5+1))m.put("express",rush.goldSide(next*5+1));
            }
            if(level==3)m.put("sinking",rush.sink);
        }
        if(game.equals("hop")){
            m.put("power",me.charge);m.put("turn",hop.turn());m.put("padScale",hop.width);
            m.put("step",me.step);
            var origin=hop.pads.get(me.step);
            m.put("origin",hop.width>1?new double[]{q(origin.x()),q(origin.z())}:
                new double[]{q(me.air>0?me.sx:me.x),q(me.air>0?me.sz:me.z)});
            if(hop.pads.size()>me.step+1){
                var a=hop.pads.get(me.step+1);
                m.put("target",new double[]{q(a.x()),q(a.z())});
                double d=hop.distance(me);
                double unit=pack.get("reach").asDouble()/30;
                double safe=pack.get("radius").asDouble()-.08;
                m.put("band",new int[]{max(1,(int)ceil((d-safe)/unit)),min(30,(int)floor((d+safe)/unit))});
                m.put("destination",pack.path("objects").path(a.kind()).asText());
                m.put("center",min(30,(int)round(d/unit)));
            }
        }
        if(game.equals("orbit")&&!hidden&&playing())orbit.describe(me,m);
        if(game.equals("move")){
            m.put("deliveries",move.loads.stream().filter(l->l.done&&l.team==me.team).count());
            m.put("teams",move.teams);
        }
        return m;
    }

    class Hop {
        record Pad(double x,double z,int kind){}
        final List<Pad> pads=new ArrayList<>();
        int turnIndex;
        double width=1,gap;
        int count;
        final Player[] bodies=new Player[16];
        final int[] touching=new int[16];
        // The centre and concentric rings fit even the circular coffee platform.
        // Every client sees exactly these world-space footprints, including the local player.
        final List<double[]> spots=new ArrayList<>();
        void ring(int count,double radius,double start){
            for(int i=0;i<count;i++){
                double a=start+i*2*PI/count;
                spots.add(new double[]{radius*cos(a),radius*sin(a)});
            }
        }
        void layout(int players){
            spots.clear();spots.add(new double[]{0,0});
            width=players<=1?1:players<=4?1.36:players<=7?1.44:2.34;
            gap=3.25*(width-1);
            if(players<=4){
                spots.add(new double[]{.87,-.87});
                spots.add(new double[]{-.87,.87});
                spots.add(new double[]{-.87,-.87});
            }else if(players<=7)ring(6,1.28,-PI/4);
            else{ring(5,1.235,-PI/4);ring(10,2.47,-PI/4);}
        }
        void place(Player p,int index){
            var a=pads.get(p.step);var offset=spots.get(index);
            p.x=a.x+offset[0];p.z=a.z+offset[1];p.y=0;p.slideOn=0;p.berth=index;
            p.hopX=p.hopZ=p.hopVX=p.hopVZ=p.contact=p.sway=p.swayV=p.rock=p.rockV=0;p.launchTick=-100;
            p.contactMask=0;
            var next=pads.get(p.step+1);
            p.facing=atan2(p.x-next.x,p.z-next.z);
        }
        double distance(Player p){
            var next=pads.get(p.step+1);
            // The standing slot must not change the power required for a perfect jump.
            var here=pads.get(p.step);
            return width>1?hypot(next.x-here.x,next.z-here.z)-gap:
                hypot(next.x-(p.air>0?p.sx:p.x),next.z-(p.air>0?p.sz:p.z));
        }
        void reserve(Player p,Pad pad,boolean wave){
            boolean[] used=new boolean[spots.size()];
            Player below=null;
            double nearest=.56;
            for(Player other:people.values()){
                if(other==p||other.waiting)continue;
                if(other.step==p.step+1){
                    used[other.berth]=true;
                    double d=other.dist(p.tx,p.tz);
                    if(other.air==0&&other.down==0&&other.online()&&d<nearest&&!claimed(other)){
                        below=other;nearest=d;
                    }
                }
                if(other.step==p.step&&other.air>0&&other.success&&other.nextBerth>=0)used[other.nextBerth]=true;
            }
            // A simultaneous wave can glance off several shoulders. Assign at
            // most one incoming player to any one support and use the closest
            // occupied approach lane with an adjacent unoccupied landing.
            if(wave&&(below==null||!adjacent(below,pad,used))){
                below=null;
                var lane=spots.get(p.berth);
                nearest=1.6;
                for(Player other:people.values()){
                    if(other.step!=p.step+1||other.air!=0||other.down!=0||other.waiting||!other.online()||claimed(other))continue;
                    double d=other.dist(pad.x+lane[0],pad.z+lane[1]);
                    if(d<nearest&&adjacent(other,pad,used)){below=other;nearest=d;}
                }
            }
            int slot=-1;double best=Double.POSITIVE_INFINITY;
            for(int i=0;i<spots.size();i++)if(!used[i]){
                var off=spots.get(i);
                double d=hypot(pad.x+off[0]-p.tx,pad.z+off[1]-p.tz);
                if(below!=null)d=hypot(pad.x+off[0]-below.x,pad.z+off[1]-below.z);
                if(below==null&&i==p.berth&&used[0])d-=3;
                // Prefer an adjacent landing with a clear exit from the helmet.
                if(below!=null){
                    // Break ties in the direction of travel; avoid sliding back through the approach.
                    double vx=below.x-p.x,vz=below.z-p.z;
                    d-=.08*((pad.x+off[0]-below.x)*vx+(pad.z+off[1]-below.z)*vz)/max(.01,hypot(vx,vz));
                }
                if(d<best-1e-6){best=d;slot=i;}
            }
            if(slot<0)throw new IllegalStateException("No free landing slot");
            p.nextBerth=slot;
            p.tx=pad.x+spots.get(slot)[0];p.tz=pad.z+spots.get(slot)[1];
            // Don't roll through an occupied inner ring to reach an outer berth.
            if(below!=null&&below.dist(p.tx,p.tz)<1.56){
                p.slideOn=below.id;p.headX=below.x;p.headZ=below.z;p.headY=1.87;p.air=17;
                double dx=p.tx-below.x,dz=p.tz-below.z;
                double vx=below.x-p.x,vz=below.z-p.z;
                double scale=max(.1,hypot(vx,vz)*hypot(dx,dz));
                p.slideArc=.17*(dx*vz-dz*vx)/scale;
                p.slideDrive=(dx*vx+dz*vz)/scale;
            }
        }
        boolean claimed(Player support){
            for(Player other:people.values())if(other.slideOn==support.id&&other.air>0)return true;
            return false;
        }
        boolean adjacent(Player base,Pad pad,boolean[] used){
            for(int i=0;i<used.length;i++)if(!used[i]){
                var off=spots.get(i);
                if(base.dist(pad.x+off[0],pad.z+off[1])<1.56)return true;
            }
            return false;
        }
        double arc(double t){
            return 6.9*t*(1-t)*(width>=1.44?1.32+.57*pow(2*t-1,2):1);
        }
        double forward(double t){
            // Arrive above the destination lane before dropping between occupied
            // outer-ring spaces. Both velocity and acceleration vanish at t=1.
            return width>=1.44?t*t*t*(10+t*(-15+6*t)):t+.56*t*(1-t)*(2*t-1);
        }
        void fly(Player p){
            if(p.slideOn>0){
                Player base=people.get(p.slideOn);
                if(base==null||!base.online()||base.air!=0||base.step!=p.step+1){
                    // The supporting player moved away. Finish the arc toward the reserved berth.
                    p.slideOn=-1;
                    p.hopX=p.hopZ=p.hopVX=p.hopVZ=0;
                }
            }
            if(p.slideOn==-1){
                // Keep the current tangent on release. A Hermite segment
                // brings lateral speed to zero at the reserved footprint.
                // Constant downward acceleration lands exactly on that tick.
                double u=1./p.air,blend=u*u*(3-2*u),carry=(1-u)*(1-u);
                p.x+=(p.tx-p.x)*blend+p.vx*carry;
                p.z+=(p.tz-p.z)*blend+p.vz*carry;
                p.y+=.028*(p.air-1)-u*p.y;
                return;
            }
            if(p.slideOn==0){
                double t=(14-p.air)/13.;
                // Bodies lean in toward the common aim point before the contact solve.
                double squeeze=p.success&&width>1?.18*pow(sin(PI*t),2):0;
                var a=pads.get(p.step+1);
                double path=forward(t);
                p.x=p.sx+(p.tx-p.sx)*path+(a.x-p.tx)*squeeze;
                p.z=p.sz+(p.tz-p.sz)*path+(a.z-p.tz)*squeeze;
                // Give a full row time to clear standing players before descending
                // into the reserved lane. Identical paths for simultaneous launches.
                p.y=arc(t);
                return;
            }
            double helmet=p.headY;
            if(p.air>8){
                double t=(18-p.air)/9.;
                Player base=people.get(p.slideOn);
                p.headX=base.x;p.headZ=base.z;
                p.headY=1.87-.86*(1-cos(.91*sqrt(base.charge/30.)));
                p.y=p.headY*t+4.86*t*(1-t);
                // Brake over the crown rather than snapping from forward travel into a side roll.
                double ease=width>=1.44?forward(t):t+.84*t*t*(1-t);
                p.x=p.sx+(p.headX-p.sx)*ease;p.z=p.sz+(p.headZ-p.sz)*ease;
                if(p.air==9){
                    base.contact=1;
                    double nx=p.tx-p.headX,nz=p.tz-p.headZ;
                    double dist=max(.01,hypot(nx,nz));
                    recoil(p,nx/dist,nz/dist,.55);
                    recoil(base,-nx/dist,-nz/dist,.45);
                    p.contact=.88;
                }
            }else{
                // Redirect horizontal motion first, then accelerate down the outside of the helmet.
                double t=(9-p.air)/8.;
                // A straight-through brush carries more speed than a reversal.
                // Ease onto the outer foot with zero horizontal end velocity.
                double slide=t*(1+t-t*t)+(.08+.26*p.slideDrive)*t*(1-t)*(1-t);
                double dx=p.tx-p.headX,dz=p.tz-p.headZ;
                // Preserve a component of the incoming tangential momentum,
                // then brake to zero lateral speed as the free foot plants.
                double curl=p.slideArc*sin(PI*t)*(1-t);
                p.x=p.headX+dx*slide-dz*curl;p.z=p.headZ+dz*slide+dx*curl;
                p.y=helmet*(1-t*t)+(.19+.04*p.slideDrive)*sin(PI*t);
            }
        }
        void begin(){
            turnIndex=0;pads.clear();pads.add(new Pad(0,0,0));
            if(mode==0)limit=0;
            layout(people.size());ensure(9);
            int i=0;
            for(Player p:people.values()){p.landAt=0;place(p,i++);}
        }
        void ensure(int n){
            while(pads.size()<=n){
                Pad a=pads.get(pads.size()-1);
                double d=3.15+gap+rng.nextDouble()*2.75;
                boolean x=rng.nextBoolean();
                pads.add(new Pad(a.x+(x?d:0),a.z-(x?0:d),pads.size()%pack.path("objects").size()));
            }
        }
        long turn(){
            var ids=people.values().stream().filter(p->!p.waiting&&p.online()).map(p->p.id).toList();
            return mode!=3||ids.isEmpty()?0:ids.get(turnIndex%ids.size());
        }
        List<Object[]> near(Player p){
            var result=new ArrayList<Object[]>();
            for(int i=max(0,p.step-3);i<min(pads.size(),p.step+7);i++){
                var a=pads.get(i);
                result.add(new Object[]{"p"+i,"step"+a.kind,q(a.x),0,q(a.z),width,1,width,0,0});
            }
            if(playing()&&!p.waiting&&pads.size()>p.step+1&&pack.path("models").has("aim")){
                // Personal aim assists stay local even in a shared match.
                var target=pads.get(p.step+1);
                result.add(new Object[]{"aim","aim",q(target.x),0,q(target.z),1,1,1,q(clock*.032),0});
                if(p.pressed){
                    double scale=pack.path("reach").asDouble()*p.charge/30/max(.01,distance(p));
                    double dx=(target.x-p.x)*scale,dz=(target.z-p.z)*scale;
                    for(int i=1;i<=8;i++){
                        double t=i/9.;
                        result.add(new Object[]{"dot"+i,"bead",q(p.x+forward(t)*dx),q(.18+arc(t)),q(p.z+forward(t)*dz),1,1,1,0,0});
                    }
                    result.add(new Object[]{"touch","landing",q(p.x+dx),0,q(p.z+dz),.46,1,.46,0,0});
                }
                if(p.landAt>0&&clock-p.landAt<9){
                    double k=q(.52+(clock-p.landAt)*.21);
                    result.add(new Object[]{"echo","echo",q(p.x),.04,q(p.z),k,1,k,0,0});
                    if(p.perfect&&pack.path("models").has("confetti")){
                        double t=(clock-p.landAt)/9.,r=q(.41+1.15*t);
                        result.add(new Object[]{"burst","confetti",q(p.x),q(3.2*t*(1-t)-.55*t),q(p.z),r,q(1-t),r,q(t),0});
                    }
                }
            }
            if(p.fx>0&&!pads.isEmpty()){
                var a=pads.get(p.step);double t=1-p.fx/22.;
                if(p.effect.equals("蒸汽")){
                    for(int i=0;i<5;i++){
                        double k=(t+i*.21)%1,r=q(.09+.19*k);
                        result.add(new Object[]{"fx"+i,"vapor",q(a.x+.63*sin(i*5+k)),q(.25+2*k),q(a.z-.55),r,r,r,0,0});
                    }
                }
                if(p.effect.equals("投篮"))
                    result.add(new Object[]{"shot","ball",q(a.x),q(1+4*t*(1-t)),q(a.z-t*1.22),.32,.32,.32,0,0});
            }
            return result;
        }
        void action(Player p,String op){
            if(op.equals("cancel")){p.pressed=false;p.jumpBuffer=p.charge=0;return;}
            if(p.down!=0||mode==3&&turn()!=p.id)return;
            // A held press in the last 200 ms primes the next jump, without charging in flight.
            if(p.air!=0){
                if(p.air<=4&&mode!=3&&op.equals("press"))p.jumpBuffer=1;
                if(op.equals("release"))p.jumpBuffer=0;
                return;
            }
            if(op.equals("press")&&!p.pressed){p.pressed=true;p.charge=1;}
            if(!op.equals("release")||!p.pressed)return;
            var a=pads.get(p.step+1);
            double dist=max(.01,distance(p)),reach=pack.get("reach").asDouble()*p.charge/30;
            p.pressed=false;p.charge=0;p.sx=p.x;p.sz=p.z;
            p.tx=p.x+(a.x-p.x)*reach/dist;p.tz=p.z+(a.z-p.z)*reach/dist;
            p.success=abs(reach-dist)<=pack.get("radius").asDouble()-.08;p.perfect=abs(reach-dist)<.25;
            p.facing=atan2(p.x-a.x,p.z-a.z);p.air=13;p.slideOn=0;p.launchTick=clock;
            p.hopX=p.hopZ=p.hopVX=p.hopVZ=p.vx=p.vz=0;
            if(width>1&&p.success)reserve(p,a,false);
        }
        // Wait for the complete input tick. Resolve simultaneous launches in
        // stable roster order, independent of packet order within the tick.
        void prepare(){
            count=0;
            for(Player p:people.values())if(!p.waiting){
                bodies[count++]=p;
                p.prevX=p.x;p.prevY=p.y;p.prevZ=p.z;p.contact*=.64;
                p.swayV=.54*p.swayV-.22*p.sway;
                p.rockV=.54*p.rockV-.22*p.rock;
                p.sway=clamp(p.sway+p.swayV,1);p.rock=clamp(p.rock+p.rockV,1);
                if(p.air==0&&p.online())settle(p);
            }
            for(int i=0;i<count;i++){
                Player a=bodies[i];
                if(a.launchTick!=clock-1||!a.success||a.air==0)continue;
                int wave=0;boolean clear=true;
                for(int j=0;j<count;j++){
                    Player b=bodies[j];
                    if(b.step==a.step+1)clear=false;
                    if(b.step==a.step&&b.air>0&&b.success){
                        if(b.launchTick!=a.launchTick){clear=false;continue;}
                        if(j<i){wave=0;break;}
                        wave++;
                    }
                }
                if(wave<2)continue;
                var pad=pads.get(a.step+1);
                for(int j=i;j<count;j++){
                    Player b=bodies[j];
                    if(b.step!=a.step||!b.success||b.air==0||b.launchTick!=a.launchTick)continue;
                    b.nextBerth=-1;b.slideOn=0;b.air=13;
                    b.tx=pad.x;b.tz=pad.z;
                    if(clear){
                        b.nextBerth=b.berth;
                        b.tx+=spots.get(b.berth)[0];b.tz+=spots.get(b.berth)[1];
                    }
                }
                if(!clear)for(int j=i;j<count;j++){
                    Player b=bodies[j];
                    if(b.step==a.step&&b.success&&b.air>0&&b.launchTick==a.launchTick)reserve(b,pad,true);
                }
            }
        }
        // A planted player can yield a little under an impulse. The outer ring
        // leaves 44 mm of safe travel at full capacity; cap recoil at 30 mm.
        void settle(Player p){
            if(abs(p.hopX)+abs(p.hopZ)+abs(p.hopVX)+abs(p.hopVZ)==0)return;
            p.hopVX=.46*p.hopVX-.30*p.hopX;p.hopVZ=.46*p.hopVZ-.30*p.hopZ;
            p.hopX+=p.hopVX;p.hopZ+=p.hopVZ;
            double d=hypot(p.hopX,p.hopZ);
            if(d>.03){p.hopX*=.03/d;p.hopZ*=.03/d;}
            if(d+hypot(p.hopVX,p.hopVZ)<.0002)p.hopX=p.hopZ=p.hopVX=p.hopVZ=0;
            var pad=pads.get(p.step);var offset=spots.get(p.berth);
            p.x=pad.x+offset[0]+p.hopX;p.z=pad.z+offset[1]+p.hopZ;
        }
        void recoil(Player p,double nx,double nz,double force){
            double c=cos(p.facing),s=sin(p.facing);
            p.sway=clamp(p.sway+force*(nx*c-nz*s),1);
            p.rock=clamp(p.rock-force*(nx*s+nz*c),1);
            if(p.air==0){
                p.hopVX+=nx*force*.038;p.hopVZ+=nz*force*.038;
            }
        }
        void deflect(Player p,double dx,double dz,double kick){
            p.x+=dx;p.z+=dz;p.hopX+=dx;p.hopZ+=dz;
            p.hopVX+=dx*kick;p.hopVZ+=dz*kick;
        }
        double clearance(double dy){
            double h=max(0,abs(dy)-.88);
            if(h>=.99)return 0;
            return (1.15-.23*min(1,h/.3))*sqrt(1-h*h/.9801);
        }
        double inverseMass(Player p){
            if(p.air==0||p.slideOn>0&&p.air<=8)return 0;
            if(p.air<=2&&p.success)return p.air==1?.015:.05;
            if(p.slideOn>0)return .14;
            return 1;
        }
        void contacts(){
            Arrays.fill(touching,0);
            // Resolve upright capsules around the ballistic paths. Standing feet are pinned.
            for(int pass=0;pass<48;pass++){
                boolean moved=false;
                for(int i=0;i<count;i++)for(int j=i+1;j<count;j++){
                    Player a=bodies[i],b=bodies[j];
                    if(a.air+b.air==0||a.slideOn==b.id&&b.air==0||b.slideOn==a.id&&a.air==0)continue;
                    double radius=clearance(a.y-b.y);
                    if(radius==0)continue;
                    double dx=a.x-b.x,dz=a.z-b.z,d=hypot(dx,dz);
                    double overlap=radius-d;
                    double nx=d<1e-7?1:dx/d,nz=d<1e-7?0:dz/d;
                    double oldX=a.prevX-b.prevX,oldZ=a.prevZ-b.prevZ;
                    double vx=dx-oldX,vz=dz-oldZ;
                    if(pass==0&&a.down==0&&b.down==0&&a.air>2&&b.air>2){
                        // Sweep the relative motion to the first contact. Using
                        // only the final normal can swap sides within one tick.
                        double r=min(radius,clearance(a.prevY-b.prevY));
                        double speed2=vx*vx+vz*vz,dot=oldX*vx+oldZ*vz;
                        double c=oldX*oldX+oldZ*oldZ-r*r;
                        double disc=dot*dot-speed2*c;
                        if(r>.01&&c>=0&&dot<0&&speed2>.0001&&disc>0){
                            double t=(-dot-sqrt(disc))/speed2;
                            if(t>=0&&t<1){
                                nx=(oldX+t*vx)/r;nz=(oldZ+t*vz)/r;
                                overlap=radius-(dx*nx+dz*nz);
                            }
                        }
                    }
                    // Keep a contact alive for a small separation band. A
                    // packed group should not exchange a fresh blow at 20 Hz.
                    boolean held=(a.contactMask&(1<<b.slot))!=0;
                    if((held&&overlap>-.035)||overlap>=.0001){
                        touching[i]|=1<<b.slot;touching[j]|=1<<a.slot;
                    }
                    if(overlap<.0001)continue;
                    double closing=max(0,-vx*nx-vz*nz);
                    double kick=pass==0&&!held?min(.055,closing*.31)/overlap:0;
                    // The lower foot and a player already sliding along a head have priority.
                    double wa=inverseMass(a),wb=inverseMass(b);
                    if(wa+wb==0)continue;
                    double shift=overlap/(wa+wb);
                    if(wa>0)deflect(a,nx*shift*wa,nz*shift*wa,kick);
                    if(wb>0)deflect(b,-nx*shift*wb,-nz*shift*wb,kick);
                    double hit=min(1,.25+closing*2+overlap*2)*(held?.42:1);
                    if(pass==0){
                        // Resolve the equal/opposite kick in each runner's own frame.
                        double impulse=min(1,.14+2.4*closing+overlap)*(held?.18:1);
                        recoil(a,nx,nz,impulse);
                        recoil(b,-nx,-nz,impulse);
                        double drag=clamp(nx*vz-nz*vx,min(.038,impulse*.065))/(wa+wb);
                        a.hopVX+=drag*nz*wa;a.hopVZ-=drag*nx*wa;
                        b.hopVX-=drag*nz*wb;b.hopVZ+=drag*nx*wb;
                    }
                    a.contact=max(a.contact,hit);b.contact=max(b.contact,hit);
                    moved=true;
                }
                if(!moved)break;
            }
            for(int i=0;i<count;i++){
                var p=bodies[i];
                p.contactMask=touching[i];
                p.vx=p.x-p.prevX;p.vz=p.z-p.prevZ;
            }
        }
        void tick(){
            if(width>1)prepare();
            String winner=null;
            if(mode==3){
                // The current holder may disappear while the charge button is down.
                long id=turn();
                for(Player p:people.values())if(p.id!=id&&p.pressed){p.pressed=false;p.charge=0;}
            }
            // A disconnected airborne player still owns a slot for 30 seconds.
            // Complete their committed jump so the body cannot hang in a lane.
            for(Player p:people.values())if(p.active()||!p.waiting&&p.air>0){
                if(p.pressed)p.charge=min(30,p.charge+1);
                if(p.air==0)continue;
                if(p.air==1)p.landSpeed=p.y*HZ;
                fly(p);
                if(width>1&&p.slideOn==0){
                    double fade=min(1,(p.air-1)/3.);
                    if(width>=1.44&&p.success)fade*=fade;
                    p.hopVX=.46*p.hopVX-.30*p.hopX;
                    p.hopVZ=.46*p.hopVZ-.30*p.hopZ;
                    p.x+=p.hopX=(p.hopX+p.hopVX)*fade;
                    p.z+=p.hopZ=(p.hopZ+p.hopVZ)*fade;
                }
                if(--p.air>0)continue;
                p.slideOn=0;p.y=0;
                p.pressed=p.success&&p.jumpBuffer>0;
                p.charge=p.pressed?1:0;p.jumpBuffer=0;
                if(p.success){
                    p.berth=p.nextBerth;p.landAt=clock;p.step++;ensure(p.step+8);
                    if(width>1){
                        double dx=p.x-p.prevX,dz=p.z-p.prevZ;
                        double magnitude=max(.2,hypot(dx,dz));
                        p.hopX=p.hopZ=p.hopVX=p.hopVZ=0;
                        recoil(p,dx/magnitude,dz/magnitude,min(.83,p.landSpeed*.052));
                    }
                    p.streak=p.perfect?min(5,p.streak+1):0;p.score+=1+p.streak;
                    int type=pads.get(p.step).kind;
                    p.flash(p.perfect?(type==1?"蒸汽":type==4?"投篮":"完美 ×"+(1+p.streak)):"+1");
                    if(mode==1&&p.step>=15)winner=winner==null?p.name:winner+"、"+p.name;
                }else{
                    p.streak=0;p.down=12;p.flash("失足");
                    if(mode==0){finish("挑战结束 · "+p.score+" 分");return;}
                }
                var a=pads.get(p.step);
                if(!p.success)place(p,p.berth);
                p.facing=atan2(p.x-pads.get(p.step+1).x,p.z-pads.get(p.step+1).z);
                if(mode==3){
                    turnIndex++;int k=0;
                    for(Player other:people.values())if(!other.waiting){
                        other.step=p.step;place(other,k++);
                    }
                }
            }
            if(width>1&&mode!=3)contacts();
            if(winner!=null){finish(winner+" 抢先抵达");return;}
            if(limit>0&&elapsed>=limit){
                if(mode==3)finish("共同完成 "+people.values().stream().mapToInt(p->p.step).max().orElse(0)+" 跳");
                else ranked();
            }
        }
    }

    class Rush {
        // The old race uses a straight longitudinal axis. Spatial tracks instead
        // keep positions, velocities, contacts and hazards in world coordinates.
        // Course indices are topological neighbours, never a search across levels.
        Circuit circuit;
        final class Circuit {
            final class Deck {
                final int i;
                double baseX,baseY,baseZ,x,y,z,lastX,lastY,lastZ,yaw,c,s,w,d,pressure;
                boolean drum;
                Deck(int index,JsonNode point){
                    i=index;
                    x=baseX=point.get(0).asDouble()/100;
                    y=baseY=point.get(1).asDouble()/100;
                    z=baseZ=point.get(2).asDouble()/100;
                }
                double side(double px,double pz){return (px-x)*c-(pz-z)*s;}
                double along(double px,double pz){return -(px-x)*s-(pz-z)*c;}
                boolean covers(double px,double pz,double margin){
                    double u=side(px,pz),v=along(px,pz);
                    return drum?u*u+v*v<=pow(w*.5+margin,2):
                            abs(u)<=w*.5+margin&&abs(v)<=d*.5+margin;
                }
                void put(String id,String kind,double across,double h,double ahead,double width,double height,double depth,double turn){
                    prop(id+i,kind,x+c*across-s*ahead,y+h,z-s*across-c*ahead,width,height,depth,yaw+turn,0);
                }
                void update(){
                    lastX=x;lastY=y;lastZ=z;
                    double side=0,lift=0;
                    boolean flag=i%5==0;
                    double t=elapsed*.05;
                    w=flag?10:8;d=flag?7.18:6.52;
                    if(!flag){
                        double weight=min(1,max(0,pressureCount[i]-1)*.46);
                        pressure+=(weight-pressure)*.12;
                        switch(level){
                            case 15->{
                                // A train of ferries moves as a wave, loaded decks sink.
                                side=2.06*sin(t*1.23+i*.84);
                                lift=(i<5?.33:1.14)*sin(t*1.48-i*.52)-.44*pressure;
                                w=6.55;d=5.26;
                            }
                            case 16->{w=7.16;d=i%5==2?5.44:6.63;}
                            case 17->{w=7.54-1.35*pressure;}
                            case 18->{w=6.96;side=1.16*sin(i*.91);}
                            case 19->{
                                // The moving rim narrows where several players converge.
                                w=9.13-1.58*pressure;
                                side=1.85*sin(t*1.02+i*.57);
                                lift=.56*cos(t*1.02+i*.57)-pressure*.37;
                            }
                            case 20->{
                                drum=true;
                                w=d=6.14;
                                side=1.49*sin(t*1.38+i*.89);
                                lift=(i<5?.32:1.26)*sin(t*1.34-i*.63)-.38*pressure;
                            }
                        }
                    }
                    x=baseX+side*c;z=baseZ-side*s;y=baseY+lift;
                    if(elapsed<=1){lastX=x;lastY=y;lastZ=z;}
                    put("road","deck",0,0,0,w,1,d,0);
                    if(i==40)put("end","raceEnd",0,0,0,1,1,1,0);
                    if(flag)return;
                    if(level==16||level==20)put("dial","dial",0,.028,0,4.64,.29,4.64,elapsed*spin(i));
                    if(level==18){
                        int dir=gust(i);
                        put("gust","stream",0,.07,0,.83,1,.73,-dir*PI/2);
                        if(i%5==2||i%5==4){
                            put("jet","fan",-dir*5.33,1.45,0,1,1,1,dir*PI/2);
                            props.get(props.size()-1)[9]=q(t*4.46);
                            put("housing","case",-dir*5.33,1.45,0,1,1,1,dir*PI/2);
                        }
                    }
                    if(rotor(i))put("w","bar",0,.45,0,level==19?8.03:5.32,.39,.44,i+elapsed*spin(i));
                    if(slider(i))put("h","bar",slide(i,elapsed),.53,0,level==17?3.47:2.72,.99,.65,0);
                }
            }
            final Deck[] road=new Deck[41];
            final int[] pressureCount=new int[41];
            Circuit(JsonNode route){
                if(route.size()!=41)throw new IllegalArgumentException("Missing stations");
                for(int i=0;i<41;i++)road[i]=new Deck(i,route.get(i));
                for(int i=0;i<=40;i++){
                    Deck a=road[max(i-1,0)],b=road[min(i+1,40)],r=road[i];
                    r.yaw=atan2(a.x-b.x,a.z-b.z);r.c=cos(r.yaw);r.s=sin(r.yaw);
                }
            }
            int gust(int i){return (i/3)%2==0?1:-1;}
            boolean rotor(int i){
                return switch(level){
                    case 15->i%10==8;
                    case 16->i%10==4;
                    case 17->i%10==7;
                    case 18->i%10==3;
                    case 19->i%5==1||i%5==3;
                    default->i%5==3;
                };
            }
            boolean slider(int i){
                return level==17&&(i%5==1||i%5==4)||level==15&&i%10==2||
                        level==18&&i%10==7||level==20&&i%10==6||level==19&&i%10==4;
            }
            double spin(int i){return (i%2==0?-1:1)*(.044+.0006*i);}
            double slide(int i,int tick){return 2.24*sin(.088*tick+i);}
            void generate(){
                Arrays.fill(pressureCount,0);
                for(Player p:people.values())if(p.active()&&!p.practice&&p.planted)pressureCount[p.node]++;
                for(Deck r:road)r.update();
            }
            // Interpolate yaw across the wrap at +/- pi. Input is relative to the
            // follow camera. Airborne momentum stays in the world frame.
            double bearing(Player p){
                Deck r=road[p.node];
                double f=clamp(r.along(p.x,p.z)/6,.5);
                Deck n=road[max(0,min(40,r.i+(f>0?1:-1)))];
                return r.yaw+abs(f)*atan2(sin(n.yaw-r.yaw),cos(n.yaw-r.yaw));
            }
            double distance(Player p){return max(0,min(240,p.node*6+road[p.node].along(p.x,p.z)));}
            void place(Player p,int flag,double across,double behind){
                Deck r=road[flag];p.node=flag;
                p.x=r.x+across*r.c+behind*r.s;p.z=r.z-across*r.s+behind*r.c;
                p.y=r.y;p.facing=r.yaw;
            }
            double floor(Player p,double x,double z){
                double best=-80;
                for(int j=max(0,p.node-1);j<=min(40,p.node+1);j++){
                    Deck r=road[j];
                    if(r.y<=p.y+.19&&r.y>best&&r.covers(x,z,.015))best=r.y;
                }
                return best;
            }
            void locate(Player p){
                Deck r=road[p.node];
                double best=hypot(p.x-r.baseX,p.z-r.baseZ);
                int nearest=p.node;
                for(int i=max(0,p.node-1);i<=min(40,p.node+1);i++){
                    Deck a=road[i];
                    double d=hypot(p.x-a.baseX,p.z-a.baseZ);
                    if(d+.024<best){nearest=i;best=d;}
                }
                p.node=nearest;
            }
            void flags(Player p){
                if(p.finished!=0||p.node==0||p.node%5!=0)return;
                Deck r=road[p.node];
                if(p.node!=p.check+5||r.along(p.x,p.z)<-.46||!r.covers(p.x,p.z,0)||
                        p.y<r.y-.15||p.y>r.y+4.2)return;
                if(p.node==40){
                    p.finished=elapsed;
                    if(!p.practice)p.score+=max(1,20-finishers++)*5;
                }else{
                    p.check=p.node;p.flash("检查点 "+p.check/5+" / 7");
                }
            }
            void advance(Player p,double oldX,double oldY,double oldZ){
                Deck r=road[p.node];
                if(p.planted){
                    if(r.covers(p.x,p.z,.28)&&abs(p.y-r.lastY)<.22){
                        p.x+=r.x-r.lastX;p.z+=r.z-r.lastZ;p.y+=r.y-r.lastY;
                        if((level==16||level==20)&&r.i%5!=0&&p.dist(r.x,r.z)<2.32){
                            double a=spin(r.i),u=p.x-r.x,v=p.z-r.z;
                            p.x=r.x+u*cos(a)+v*sin(a);p.z=r.z+v*cos(a)-u*sin(a);
                        }
                    }
                }
                if(level==18&&r.i%5!=0){
                    double push=gust(r.i)*(p.planted?.104:.145);
                    p.x+=r.c*push;p.z-=r.s*push;
                }
                p.x+=p.vx/HZ;p.z+=p.vz/HZ;
                if(p.planted&&p.down==0)p.travel+=hypot(p.vx,p.vz)/HZ;
                locate(p);
                double source=p.y;
                double floor=floor(p,p.x,p.z);
                p.vy-=(p.vy>0?20.6:25.4)/HZ;
                p.y+=p.vy/HZ;
                floor=barFloor(p,source,floor);
                boolean grounded=p.y<=floor&&source>=floor-.19&&p.vy<=0;
                if(grounded){
                    if(!p.planted){p.contactSpeed=-p.vy;p.landAt=clock;}
                    p.y=floor;p.vy=0;p.progress=max(p.progress,p.node);
                }
                p.planted=grounded;p.coyote=grounded?2:max(0,p.coyote-1);
                if(p.y<road[p.node].y-4.25||p.y< -2.94){fall(p);return;}
                if(!p.onBar&&p.guard==0)for(Object[] a:obstacles)if(strike(p,a,oldX,oldY,oldZ))break;
            }
        }
        int tiles,span;
        double[] angle;
        int[] sink;
        void configure(){
            span=level>=9?pack.get("expertSpan").asInt():pack.get("span").asInt();
            tiles=span/6-1;
            if(tiles<1||tiles>64||span!=(tiles+1)*6)throw new IllegalArgumentException("Invalid circuit");
            angle=new double[tiles+1];sink=new int[tiles+1];
            JsonNode route=pack.get("scenes").get(level).get("route");
            circuit=route==null?null:new Circuit(route);
        }
        // A distinct pair of route decisions for each discipline.
        boolean fork(int i){
            if(i<=0||i>tiles||i%5==0)return false;
            int n=i/5;
            return switch(level){
                case 9->n==2||n==6;
                case 10->n==3||n==7;
                case 11->n==1||n==5;
                case 12->n==4||n==7;
                case 13->n==2||n==5;
                case 14->n==1||n==6;
                default->false;
            };
        }
        // The server, shadow, floor and mechanism all use the same deck height.
        final double[] ballast=new double[65];
        final int[] pressure=new int[65],tide=new int[65];
        double elevation(int i){
            int k=i%5;
            return switch(section(i)){
                case 9->(k==4?1.38:k*(.71+.085*stage(i)))-ballast[i];
                case 10->k==1?0:k==4?2.64:1.34;
                case 16->k==4?1.74:k*1.03;
                default->0;
            };
        }
        void loadDecks(){
            if(level<9)return;
            Arrays.fill(pressure,0);
            for(Player q:people.values()){
                if(!q.active()||q.practice||!q.planted)continue;
                int i=(int)round(-q.z/6);
                if(i<1||i>tiles||i%5==0)continue;
                pressure[i]++;
            }
            for(int i=1;i<=tiles;i++){
                double load=min(1,max(0,pressure[i]-1)*.46);
                ballast[i]+=(load-ballast[i])*.12;
                if(level==13&&pressure[i]>1&&elapsed%3==0)tide[i]++;
            }
        }
        int stage(int i){return i/10;}
        int goldSide(int i){return ((level+(i/5>=4?1:0))%2==0)?1:-1;}
        int combo(int i){return (level+stage(i))%4;}
        double lowX(int i){
            return -goldSide(i)*(i%5==4?2.85:3.16+(level==11?1.08:.62)*sin(i*1.71));
        }
        double highX(int i){
            // Four distinct lines per lap: out-in, inward arc, in-out, outward arc.
            double bend=switch(combo(i)){
                case 0->i%5==2?.73:-.71;
                case 1->i%5==2?-.98:-.59;
                case 2->i%5==2?-.76:.82;
                default->i%5==2?.92:1.01;
            };
            double drift=level==9?.66*sin(elapsed*.072+i):0;
            return goldSide(i)*(3.17+(i%5==2||i%5==3?bend:0)+drift);
        }
        double highY(int i){
            int k=i%5;
            double rise=switch(level){case 9->.84;case 10->1.18;case 11->.98;case 12->1.12;case 13->.80;default->1.24;};
            return k==4?rise*1.6:rise*k;
        }
        double highWidth(int i){return 3.5-.23*stage(i)+(level==9?.35:0);}
        double highDepth(int i){return i%5==1?5.64:5.18-.13*stage(i);}
        double lowWidth(int i){return i%5==4?5.3:4.78-.16*stage(i);}
        double slideX(int i,int t){return lowX(i)+sin(t*(.074+.006*stage(i))+i)*1.47;}
        void branches(int i,double z){
            int k=i%5,type=combo(i);
            double low=lowX(i),high=highX(i),y=highY(i);
            prop("azure"+i,"deck",low,0,z,lowWidth(i),1,5.98,0,0);
            prop("gold"+i,"deck",high,y,z,highWidth(i),1,highDepth(i),0,0);
            if(k==1){
                prop("fork"+i,"beacon",goldSide(i)*2.95,0,z+3.91,1,1,1,0,0);
            }
            // Alternate a sliding blocker, a sweeper and an opposing gust.
            if((level==11&&k%2==0)||(level!=11&&level!=10&&((type==0||type==3)&&k==2||type==1&&k==3))){
                prop("h"+i,"bar",slideX(i,elapsed),.52,z,2.32,.94,.56,0,0);
            }
            if(level==10&&(k==1||k==3)){
                prop("spring"+i,"pad",low,.09,z,3.54,.19,3.04,0,0);
                prop("halo"+i,"loop",lowX(i+1),3.29,z-6,3.92,3.92,3.92,0,elapsed*.034);
            }
            if(level!=11&&level!=10&&(type==2&&k==2||type==3&&k==4||type==1&&k==1)){
                prop("w"+i,"bar",low,.49,z,4.45,.44,.45,elapsed*sweep(i)+i,0);
            }
            if(level!=10&&level!=11&&((type==0&&k>=3)||(type==2&&k==4))){
                prop("draft"+i,"stream",low,.065,z,1,1,.70,-goldSide(i)*PI/2,0);
            }
            if(k==3){
                prop("zip"+i,"boost",high,y+.05,z,highWidth(i)*.82,1,3.65,0,0);
            }
        }
        double splitFloor(int i,double x,double z){
            if(abs(z+6*i)<=highDepth(i)*.5+.008&&abs(x-highX(i))<=highWidth(i)*.5)return highY(i);
            if(abs(x-lowX(i))<=lowWidth(i)*.5)return 0;
            return -12;
        }
        // 0 = approach or safe checkpoint. The final relay changes discipline
        // only after a marked checkpoint, so a fall never restarts a prior section.
        int section(int i){
            if(i<1||i>tiles||i%5==0||level<9)return 0;
            if(fork(i))return 15;
            return level!=14?level:(i/5%2==0?16:17);
        }
        double ferry(int i,int tick){
            return (i%2==0?1:-1)*(1.91+.28*stage(i))*sin(tick*(.057+.006*stage(i))+i*.29);
        }
        double portal(int i){
            return (i%5==2?-1:1)*(2.15+.83*sin(elapsed*(.065+.007*stage(i))+i));
        }
        double opening(int i){return 1.79-.115*stage(i)-.23*ballast[i-1];}
        double hoop(int i){return (i/5%2==0?1:-1)*(i%5==2?-1:1)*(1.96+.16*stage(i));}
        int wind(int i){return (i%5<3?1:-1)*(stage(i)%2==0?1:-1);}
        int phase(int i,int lane){
            int step=47-3*stage(i);
            return Math.floorMod(elapsed+tide[i]+13*i+step*lane,3*step);
        }
        int tileState(int i,int lane){
            int step=47-3*stage(i),clock=phase(i,lane);
            // A packed row submerges earlier, but a path with a full warning remains.
            int advance=(int)(ballast[i]*11);
            return clock<step?0:clock>=3*step-21-advance?1:2;
        }
        void tiles(int i,double z){
            for(int lane=-1;lane<=1;lane++){
                int state=tileState(i,lane);
                String id=i+"_"+(lane+1);
                // Only solid tiles are exposed as decks to the two foot solvers.
                if(state==0)prop("void"+id,"ghost",lane*3.2,-1.05,z,3.14,1,5.92,0,0);
                else prop((state==1?"warn":"live")+id,"deck",lane*3.2,0,z,3.14,1,5.92,0,0);
            }
        }
        void features(int i,double z,int kind){
            int k=i%5;
            if(kind==9){
                prop("rail"+i,"rail",0,elevation(i)-.76,z,10.4,1,1,0,0);
            }else if(kind==10){
                int n=k%2==1?i+1:i;
                double x=hoop(n);
                if(k%2==1)prop("a"+i,"pad",x,elevation(i)+.09,z-1.05,3.18,.19,3.03,0,0);
                else prop("loop"+i,"loop",x,elevation(i-1)+3.27,z,3.65,3.65,3.65,0,elapsed*.029);
            }else if(kind==11&&k%2==0){
                double gap=portal(i),r=opening(i);
                for(int sign:new int[]{-1,1}){
                    double end=gap+sign*r,outer=sign*5.55;
                    prop("wall"+i+"_"+sign,"wall",(outer+end)/2,1.71,z,abs(outer-end),3.42,.56,0,0);
                }
            }else if(kind==16){
                prop("gear"+i,"dial",center(i),elevation(i)+.025,z,4.35,.31,4.35,(i%2==0?1:-1)*elapsed*.044,0);
            }else if(kind==17){
                if(k%2==1)prop("h"+i,"bar",gate(i,elapsed),.57,z,3.87,1.02,.8,0,0);
                else prop("w"+i,"bar",center(i),.47,z,5.68,.42,.47,elapsed*sweep(i)+i,0);
            }else if(kind==12){
                int side=wind(i);
                prop("wind"+i,"stream",center(i),.06,z,.91,1,width(i)/8,-side*PI*.5,0);
                if(k==1||k==3){
                    prop("fan"+i,"fan",center(i)-side*(width(i)*.5+1.74),1.52,z-2,1,1,1,side*PI*.5,elapsed*.23);
                    prop("case"+i,"case",center(i)-side*(width(i)*.5+1.74),1.52,z-2,1,1,1,side*PI*.5,0);
                }
            }
        }
        // A sliding doorway stops forward progress. Sliding along the face and
        // backing away both remain possible even when several runners arrive.
        void doorway(Player p){
            int i=(int)round(-p.z/6);
            if(section(i)!=11||i%5%2!=0||p.y< -1.8)return;
            double dz=p.z+6*i;
            if(abs(dz)>=.68)return;
            double offset=p.x-portal(i),r=opening(i)-.39;
            if(abs(offset)<=r)return;
            if(abs(offset)-r<.68-abs(dz)){
                double dx=copySign(r,offset)-offset;
                p.x+=dx;
                if(p.body!=null)p.body.translate(dx,0,0,0);
            }else{
                double dzFix=copySign(.68,dz)-dz;
                p.z+=dzFix;
                if(p.vz*dzFix<0)p.vz=0;
                if(p.body!=null)p.body.translate(0,dzFix,0,0);
            }
        }
        void scoreLoops(Player p,double oldX,double oldY,double oldZ){
            int i=(int)round(-p.z/6);
            if(level!=10||i<1||i>tiles||i%5==0||i%5%2!=0||p.z>=oldZ||p.z> -6*i||oldZ<=-6*i)return;
            long bit=1L<<i;
            if((p.loops&bit)!=0)return;
            double f=(oldZ+6*i)/(oldZ-p.z);
            double dx=oldX+(p.x-oldX)*f-(fork(i)?lowX(i):hoop(i));
            double dy=oldY+(p.y-oldY)*f+.92-(fork(i)?3.29:elevation(i-1)+3.27);
            if(dx*dx+dy*dy<=1.54*1.54){
                p.loops|=bit;
                if(!p.practice)p.score+=2;
                p.flash(p.practice?"穿环成功":"穿环 +2");
            }
        }
        double center(int i){
            if(section(i)==9)return ferry(i,elapsed);
            if(section(i)==12)return 2.38*sin(i*1.016);
            if(section(i)==16)return 2.24*sin(i*1.34);
            if(section(i)==17)return 1.38*cos(i*.88);
            if(level==3)return sin(i*1.73)*2;
            if(level==6)return sin(i*.79)*2.05;
            return 0;
        }
        double width(int i){
            if(section(i)==9)return 5.35-.32*stage(i);
            if(section(i)==12)return 7.35-.58*stage(i);
            if(section(i)==16)return 5.46-.29*stage(i);
            if(section(i)==17)return 7.1-.36*stage(i);
            if(section(i)==10)return 9.5;
            return level==3?6.4:level==6?(i%4==0?8:6.5):10;}
        // Cut a water gap between each springboard and scoring hoop. Leave the
        // approach to the next spring solid for steering and recovery.
        double deckZ(int i){
            return -6.*i+(section(i)==10?(i%5%2==1?.39:-.73):0);
        }
        double depth(int i){
            if(section(i)==10)return i%5%2==1?5.2:4.52;
            return section(i)==9?4.63:section(i)==16?4.71:level==3?5.1:5.98;
        }
        double fastLane(int i){return (i/4)%2==0?1.85:-1.85;}
        double gate(int i,int tick){
            if(fork(i))return slideX(i,tick);
            if(section(i)==17)return center(i)+2.54*sin(tick*.106+i);
            if(level==1)return sin(tick*.055+i)*3;
            if(level==6)return center(i)+sin(tick*.082+i)*2.1;
            if(level==7)return -fastLane(i)+sin(tick*.051+i)*1.42;
            return sin(tick*.09)*2;
        }
        int finishers;
        double radius;
        void begin(){
            Arrays.fill(angle,0);Arrays.fill(sink,0);
            Arrays.fill(tide,0);Arrays.fill(ballast,0);finishers=elapsed=0;props.clear();obstacles.clear();radius=11;
            if(mode==1&&round==2)level=5;
            configure();
            limit=HZ*(level>=9?105:pack.get("seconds").asInt());
            for(Player p:people.values())if(!p.out){p.reset();p.progress=p.respawns=0;p.loops=0;spawn(p);}
            course();
        }
        void spawn(Player p){
            p.x=(p.slot%4-1.5)*1.55;p.z=2-(p.slot/4)*1.15;
            p.body=null;p.onBar=false;p.clearedAt=-100;p.bumpGuard=p.brace=0;p.shoveX=p.shoveZ=p.imbalance=0;
            p.guard=20;p.y=p.vy=p.vx=p.vz=p.spin=p.travel=0;
            p.node=0;
            if(circuit!=null)circuit.place(p,0,p.x,p.z);
            p.planted=true;p.rebounced=false;p.coyote=2;p.air=p.jumpBuffer=p.hitAt=p.landAt=0;
        }
        void action(Player p,String op){
            if(op.equals("jump")){
                if(p.down>0){
                    if(p.body!=null){
                        if(p.body.rise==0)p.body.quick=true;
                    }
                    else if(p.planted)p.down=min(p.down,4);
                    return;
                }
                p.jumpBuffer=3;
            }
            if(op.equals("dive")&&p.cool==0&&p.down==0){
                p.air=7;p.cool=27;p.vy=max(2,p.vy);p.planted=false;p.coyote=p.jumpBuffer=0;
                p.vx-=sin(p.facing)*5.6;p.vz-=cos(p.facing)*5.6;
            }
            if(op.equals("use")&&mode==2)for(Player a:people.values()){
                if(a!=p&&a.team==p.team&&a.dist(p.x,p.z)<3){if(a.body!=null){if(a.body.rise==0)a.body.quick=true;}else a.down=min(a.down,4);a.guard=28;}
            }
        }
        void course(){
            if(circuit!=null){circuit.generate();return;}
            loadDecks();
            if(level==5){
                radius=max(2.3,11-elapsed*.0063);
                prop("ring","ring",0,0,0,radius*2,1,radius*2,0,0);
                prop("arm","bar",0,.5,0,radius*2,.48,.55,elapsed*.04+elapsed*elapsed*.000017,0);
                if(elapsed>=240)prop("inner","bar",0,.38,0,radius*.94,.37,.43,PI/2-(elapsed-240)*.052,0);
                return;
            }
            for(int i=1;i<=tiles;i++){
                double z=-6*i,x=center(i);
                int kind=section(i);
                if(kind==15){branches(i,z);continue;}
                if(kind==13){tiles(i,z);continue;}
                if(kind!=0){
                    features(i,z,kind);
                    if(stage(i)>0&&i%5==3&&(kind==11||kind==12))
                        prop("w"+i,"bar",0,.48,z,5.28,.43,.44,elapsed*sweep(i)+i,0);
                    if(stage(i)>=2&&kind==10&&i%5==4)
                        prop("w"+i,"bar",0,elevation(i)+.48,z,5.44,.43,.44,elapsed*sweep(i)+i,0);
                }
                if(level==1&&i%5!=0){
                    double tilt=0;
                    for(Player p:people.values())if(!p.practice&&p.active()&&abs(p.z-z)<2.75&&p.y<1.5)tilt-=p.x*.092;
                    angle[i]+=(clamp(tilt,.52)-angle[i])*.11;
                }
                if(sink[i]>0&&++sink[i]>90)sink[i]=0;
                double y=sink[i]>21?-min(4,(sink[i]-21)*.15):0;
                prop("d"+i,"deck",x,y+elevation(i),deckZ(i),width(i),1,depth(i),0,angle[i]);
                // Checkpoint platforms always stay level, clear and above the water.
                if(i%5==0)continue;
                if(level==6&&i%2==0)prop("h"+i,"bar",gate(i,elapsed),.48,z,2.95,.82,.6,0,0);
                if(level==7){
                    if(i%4==3)prop("a"+i,"pad",fastLane(i),.09,z,2.8,.19,2.8,0,0);
                    else prop("b"+i,"belt",fastLane(i),.053,z,3,.09,5.5,0,0);
                    if(i%4==0)prop("h"+i,"bar",gate(i,elapsed),.58,z,4.1,1.02,.58,0,0);
                }
                if(level==8){
                    if(i%3!=0)prop("w"+i,"bar",i%2==0?1.93:-1.93,.54,z,6.42,.5,.56,elapsed*sweep(i)+i,0);
                    else prop("a"+i,"pad",0,.09,z,2.7,.19,2.7,0,0);
                }
                if(i>9){
                    if(level==0&&i%4==3)prop("a"+i,"pad",0,.09,z,2.6,.19,2.6,0,0);
                    if(level==1&&i%3==0)prop("b"+i,"belt",0,.053,z,2.6,.09,5,0,0);
                    if((level==3||level==4)&&i%6==4)prop("w"+i,"bar",x,.52,z,level==3?4.8:7.8,.46,.46,elapsed*sweep(i)+i,0);
                }
                if(level==0&&i%2==0){
                    prop("j"+i,"takeoff",0,0,z+4.8,1,1,1,0,0);
                    prop("w"+i,"bar",0,.48,z,7.2,.42,.48,elapsed*sweep(i)+i,0);
                }
                if(level==1&&i%3==2)prop("h"+i,"bar",sin(elapsed*.055+i)*3,.45,z,2.6,.76,.48,0,0);
                if(level==3&&i%3==0)prop("a"+i,"pad",x,.09,z,2.6,.19,2.6,0,0);
                if(level==2){
                    boolean cart=i%3==0;
                    double velocity=cart?-.056:.072;
                    prop("f"+i,cart?"cart":"fruit",sin(i+elapsed*velocity)*4,.65,z,1.65,1.34,1.36,0,cart?0:elapsed*.16);
                    if(i==5||i==8||i==13||i==17)prop("f"+(i+100),"fruit",sin(i+PI+elapsed*.072)*4,.65,z-1.5,1.65,1.34,1.36,0,-elapsed*.16);
                }
                if(level==4){
                    if(i%3==1)prop("b"+i,"belt",lane(i),.053,z,3,.09,5.21,0,0);
                    if(i%3==2)prop("a"+i,"pad",lane(i),.09,z,3,.19,3,0,0);
                    if(i%3==0)prop("h"+i,"bar",sin(elapsed*.09)*2,.52,z,5.9,.88,.4,0,0);
                }
            }
        }
        final List<Object[]> obstacles=new ArrayList<>();
        // Prepare the four swept poses once per tick for all bodies.
        final List<RushBody.Hazard> sweepers=new ArrayList<>();
        void prepareHazards(){
            int count=0;
            for(Object[] prop:props){
                if(!"bar".equals(prop[1])&&!"cart".equals(prop[1])&&!"fruit".equals(prop[1]))continue;
                if(count==sweepers.size())sweepers.add(new RushBody.Hazard());
                Object[] old=count<obstacles.size()?obstacles.get(count):null;
                sweepers.get(count).update(prop,old!=null&&old[0].equals(prop[0])?old:prop);
                if(old==null)obstacles.add(prop);else obstacles.set(count,prop);
                count++;
            }
            while(obstacles.size()>count)obstacles.remove(count);
            while(sweepers.size()>count)sweepers.remove(count);
        }
        double floorAt(Player p,double x,double z){
            return circuit==null?floorAt(x,z):circuit.floor(p,x,z);
        }
        double floorAt(double x,double z){
            if(level==5)return hypot(x,z)<radius?0:-12;
            if(abs(x)<6.5&&(abs(z)<4||abs(z+span)<4))return 0;
            int i=(int)round(-z/6);
            if(fork(i))return splitFloor(i,x,z);
            if(i<1||i>tiles||abs(z-deckZ(i))>depth(i)*.5+.012||abs(x-center(i))>width(i)*.5)return -12;
            if(section(i)==13){
                int lane=(int)round(x/3.2);
                if(abs(lane)>1||tileState(i,lane)==0)return -12;
            }
            if(level==3&&sink[i]>21)return -12;
            return elevation(i)+tan(angle[i])*(x-center(i));
        }
        void topple(Player p,double power){
            p.axis=atan2(p.vx,p.vz)-p.facing;
            p.spin=3.2+.99*power;p.hitAt=clock;p.rebounced=false;
            p.guard=28;p.down=14;p.bumpGuard=34;
            p.air=p.coyote=p.jumpBuffer=0;p.planted=p.onBar=false;
            p.body=new RushBody(p);
            p.brace=0;p.imbalance=0;
        }
        void push(Player p,double nx,double nz,double depth,double impulse,double speed){
            p.x+=nx*depth;p.z+=nz*depth;
            p.vx+=nx*impulse;p.vz+=nz*impulse;
            if(p.body!=null)p.body.translate(nx*depth,nz*depth,nx*impulse,nz*impulse);
            else{
                p.shoveX=clamp(p.shoveX+nx*(depth*2+impulse*.094),1);
                p.shoveZ=clamp(p.shoveZ+nz*(depth*2+impulse*.094),1);
                // Count approach energy once per pair, never the five positional passes.
                if(speed>2.5&&p.down==0&&p.bumpGuard==0){
                    double lateral=abs(nx*cos(p.facing)-nz*sin(p.facing));
                    p.imbalance+=pow(speed/13.,2)*(.88+.28*lateral+(p.planted?0:.12));
                    if(p.imbalance>.18)p.brace=max(p.brace,6);
                }
                if(p.down==0&&p.bumpGuard==0&&speed>4&&(speed>12.8||p.imbalance>1.12)){
                    double kick=min(5.35,speed*.29);
                    p.vx=nx*kick+p.vx*.16;p.vz=nz*kick+p.vz*.16;
                    p.vy=max(2.65,kick*.72);
                    topple(p,kick);p.flash("撞倒");
                }
            }
        }
        // Resolve chains with several small projections. Practice players cannot
        // interfere with ranked participants. Stepping above a fallen runner is legal.
        // A horizontal torso can extend past the normal running capsule.
        // Test the swept body's current chest/head against the other player's
        // standing column or their own fallen spine. Keep the impulse bounded.
        void separateTorso(Player a,Player b){
            if(a.body==null||a.dist(b.x,b.z)>2.65)return;
            double depth=0,nx=0,nz=0;
            for(int i=1;i<a.body.j.length;i++){
                // Include moving wrists, elbows, knees and heels. Hips and shoulders
                // are already protected by the chest and standing column.
                if(i>=3&&i%3==0)continue;
                RushBody.Point m=a.body.j[i];
                for(int k=0;k<(b.body==null?1:3);k++){
                    RushBody.Point n=b.body==null?null:b.body.j[k];
                    double dx=m.x-(n==null?b.x:n.x),dz=m.z-(n==null?b.z:n.z);
                    double dy=n==null?max(0,abs(m.y-b.y-.93)-.65):m.y-n.y;
                    double reach=(i==1?.35:i==2?.309:m.r)+(n==null?.365:k==2?.309:.35);
                    if(abs(dy)>=reach)continue;
                    double d=hypot(dx,dz);
                    double gap=sqrt(reach*reach-dy*dy)-d;
                    if(gap>depth){
                        nx=d<1e-5?1:dx/d;nz=d<1e-5?0:dz/d;depth=gap;
                    }
                }
            }
            if(depth<=0)return;
            double force=min(.9,max(0,(b.vx-a.vx)*nx+(b.vz-a.vz)*nz)*.32);
            double correction=min(.085,depth*.48);
            push(a,nx,nz,correction,force,0);
            push(b,-nx,-nz,correction,force,0);
        }
        void contacts(){
            var players=people.values().stream().filter(Player::active).toList();
            for(int pass=0;pass<7;pass++){
              for(int i=0;i<players.size();i++)for(int k=i+1;k<players.size();k++){
                Player a=players.get(i),b=players.get(k);
                if(a.practice!=b.practice)continue;
                if(dxFar(a,b))continue;
                separateTorso(a,b);separateTorso(b,a);
                if(pass>=4&&a.body!=null&&b.body!=null)a.body.separateLimbs(b.body);
                double dx=a.x-b.x,dz=a.z-b.z;
                double dy=a.y-b.y;
                double overlap=dy>0?(b.body==null?1.87:.73)-dy:(a.body==null?1.87:.73)+dy;
                if(overlap<=0)continue;
                double width=(a.body!=null||b.body!=null?1.15:1.055)*min(1,sqrt(overlap*1.55));
                double dist=hypot(dx,dz);
                if(dist>=width)continue;
                double x=dist<.0001?1:dx/dist,z=dist<.0001?0:dz/dist;
                double speed=max(0,(b.vx-a.vx)*x+(b.vz-a.vz)*z);
                // Compress a crowd without repeatedly adding rebound energy at rest.
                double bounce=.06+.14*min(1,speed/10);
                double force=speed*(1+bounce)*.5,depth=(width-dist)*.49;
                double hit=pass==0?speed:0;
                push(a,x,z,depth,force,hit);push(b,-x,-z,depth,force,hit);
              }
              // Crowd pressure can undo an earlier floor or wall projection.
              for(Player p:players){
                  if(p.body==null||p.body.rise>0)clearRecovery(p);
                  if(level==11||level==14)doorway(p);
                  if(pass>=4&&p.body!=null)p.body.finishContacts(this);
              }
            }
        }
        boolean dxFar(Player a,Player b){
            double range=a.body==null&&b.body==null?1.06:2.75;
            return abs(a.x-b.x)>range||abs(a.z-b.z)>range||abs(a.y-b.y)>2.6;
        }
        void fall(Player p){
            p.body=null;
            if(level==5){
                p.finished=elapsed;p.score+=elapsed/20;
                return;
            }
            spawn(p);p.respawns++;
            if(circuit!=null&&p.check>0){
                for(double lane:new double[]{0,-1.18,1.18,-2.36,2.36,-3.54,3.54}){
                    circuit.place(p,p.check,lane,0);
                    boolean free=true;
                    for(Player q:people.values())if(q!=p&&q.active()&&q.practice==p.practice&&abs(q.y-p.y)<2&&q.dist(p.x,p.z)<1.12){free=false;break;}
                    if(free)break;
                }
            }else if(p.check>0){
                p.z=-p.check*6;p.x=center(p.check);
                // Prefer the middle of the lit stripe, then a vacant adjacent lane.
                for(double lane:new double[]{0,-1.13,1.13,-2.26,2.26}){
                    if(abs(lane)>width(p.check)*.5-.55)continue;
                    double x=center(p.check)+lane;
                    boolean free=true;
                    for(Player q:people.values())if(q!=p&&q.active()&&q.practice==p.practice&&q.dist(x,p.z)<1.1){free=false;break;}
                    if(free){p.x=x;break;}
                }
            }
            if(circuit==null)p.facing=0;
            p.down=0;p.cool=0;p.guard=20;p.bumpGuard=14;
            p.flash(p.check==0?"返回起点":"返回检查点 "+p.check/5);
        }
        double lane(int i){return i<=3?0:i<=6?-1.95:1.95;}
        double sweep(int index){
            if(level==8)return (index%2==0?-1:1)*(.05+.0019*index);
            if(level==14)return index%5==2?.068:-.083;
            if(index>9)return (index%4==0?-.066:.062)+.009*sin(index);
            return switch(index){case 2->.046;case 4->-.05;case 6->.078;case 8->-.085;default->.055;};}

        // Transfer the local surface velocity to a runner, including the tangential
        // velocity of an arm. Sweep in substeps so fast tips cannot skip a player.
        boolean strike(Player p,Object[] a,double oldX,double oldY,double oldZ){
            String kind=(String)a[1],key=(String)a[0];
            if(!kind.equals("bar")&&!kind.equals("fruit")&&!kind.equals("cart"))return false;
            double cx=(double)a[2],cz=(double)a[4],yaw=(double)a[8],delta=0,shift=0;
            double w=(double)a[5]/2,d=(double)a[7]/2,top=(double)a[3]+(double)a[6]/2;
            if(abs(p.z-cz)>w+d+1.3||min(p.y,oldY)>top||max(oldY,p.y)<-.45)return false;
            // A clean landing on the padding never counts as a side strike.
            if(kind.equals("bar")&&oldY>=top-.035&&p.vy<=0)return false;
            double shiftZ=0;
            if(circuit!=null){
                int i=Integer.parseInt(key.substring(1));
                var r=circuit.road[i];
                double slide=key.startsWith("h")?circuit.slide(i,elapsed)-circuit.slide(i,elapsed-1):0;
                shift=r.x-r.lastX+r.c*slide;shiftZ=r.z-r.lastZ-r.s*slide;
                if(key.startsWith("w"))delta=circuit.spin(i);
            }else if(key.equals("inner"))delta=-.052;
            else if(key.equals("arm"))delta=.04+(elapsed*2-1)*.000017;
            else{
                int i=Integer.parseInt(key.substring(1));
                if(key.startsWith("w"))delta=sweep(i);
                else if(level==2)shift=cx-sin(i%100+(i>100?PI:0)+(elapsed-1)*(kind.equals("cart")?-.056:.072))*4;
                else shift=cx-gate(i,elapsed-1);
            }
            for(int part=1;part<=4;part++){
                double f=1-part*.25,y=p.y+(oldY-p.y)*f;
                if(y>=top-.015||y<-.45||y+1.72<(double)a[3]-(double)a[6]/2)continue;
                double x=p.x+(oldX-p.x)*f-cx+shift*f,z=p.z+(oldZ-p.z)*f-cz+shiftZ*f;
                double r=yaw-delta*f,c=cos(r),s=sin(r);
                double u=x*c-z*s,v=x*s+z*c;
                if(abs(u)>w+.3||abs(v)>d+.3)continue;
                double sx=(shift+z*delta)*HZ,sz=(shiftZ-x*delta)*HZ;
                double dx=sx-p.vx,dz=sz-p.vz;
                boolean side=w-abs(u)<d-abs(v);
                double nx=side?c:s,nz=side?-s:c;
                double sign=copySign(1,side?u:v);
                if(abs(side?u:v)<.07)sign=copySign(1,dx*nx+dz*nz);
                nx*=sign;nz*=sign;
                double escape=min(.42,.32+(side?w-abs(u):d-abs(v))+max(0,sx*nx+sz*nz)*f/HZ);
                p.x+=nx*escape;p.z+=nz*escape;
                double closing=max(0,dx*nx+dz*nz);
                double power=min(10.6,3.85+.62*closing+.18*hypot(sx,sz));
                // A runner who cleared the spindle can still catch the retreating
                // tip at ankle height. Let the foam push them, without another launch.
                if(level==0&&clock-p.clearedAt<=11&&p.clearedBar==(int)cz&&p.z<cz&&p.vz<0){
                    push(p,nx,nz,0,min(2.4,closing),0);
                    p.guard=max(p.guard,4);p.brace=max(p.brace,3);
                    return true;
                }
                if(closing<1.65&&power<5.35&&p.planted){
                    push(p,nx,nz,.065,2.65+closing,6.6);
                    p.guard=5;
                    return true;
                }
                p.vx=nx*power+clamp(.16*sx+.13*p.vx,1.9);
                p.vz=nz*power+clamp(.16*sz+.13*p.vz,1.9);
                p.vy=2.7+power*.39;topple(p,power);
                p.flash("碰撞");return true;
            }
            return false;
        }
        // Recovery immunity prevents a second launch, but a moving sweeper
        // must still carry the support point. Project against its local box.
        void clearRecovery(Player p){
            if(p.onBar)return;
            for(Object[] prop:obstacles){
                if(p.y< -1.65||p.y+1.72<(double)prop[3]-(double)prop[6]*.5||p.y>=(double)prop[3]+(double)prop[6]*.5-.015)continue;
                double angle=(double)prop[8],c=cos(angle),s=sin(angle);
                double dx=p.x-(double)prop[2],dz=p.z-(double)prop[4];
                double u=dx*c-dz*s,v=dx*s+dz*c;
                double gapX=(double)prop[5]*.5+.4-abs(u);
                double gapZ=(double)prop[7]*.5+.4-abs(v);
                if(gapX<=0||gapZ<=0)continue;
                double offset=min(.49,min(gapX,gapZ));
                double x=gapX<gapZ?copySign(offset,u):0,z=gapZ<=gapX?copySign(offset,v):0;
                dx=x*c+z*s;dz=z*c-x*s;
                p.x+=dx;p.z+=dz;
                if(p.body!=null)p.body.translate(dx,dz,0,0);
            }
        }
        double barFloor(Player p,double oldY,double floor){
            if(p.vy>0||p.down>0)return floor;
            for(Object[] a:obstacles){
                if(!"bar".equals(a[1]))continue;
                double top=(double)a[3]+(double)a[6]*.5;
                if(oldY<top-.035||p.y>top||floor>=top)continue;
                double x=p.x-(double)a[2],z=p.z-(double)a[4],angle=(double)a[8];
                double c=cos(angle),s=sin(angle);
                double sole=level==0?.27:.14;
                if(abs(x*c-z*s)<(double)a[5]*.5+sole&&abs(x*s+z*c)<(double)a[7]*.5+sole){
                    floor=top;p.onBar=true;
                }
            }
            return floor;
        }
        void checkpoint(Player p){
            if(circuit!=null){circuit.flags(p);return;}
            if(level==5||p.y<-.15||p.y>4||p.finished!=0)return;
            int i=(int)round(-p.z/30)*5;
            if(i<=p.check||i>tiles||abs(p.z+6*i)>.53||abs(p.x-center(i))>width(i)*.5)return;
            p.check=i;p.flash("检查点 "+i/5+" / "+tiles/5);
        }
        void run(Player p){
            p.onBar=false;
            final double oldX=p.x,oldY=p.y,oldZ=p.z;
            if(p.down==0){
                p.spin=0;p.hitAt=0;
                if(p.jumpBuffer>0&&p.coyote>0){
                    p.vy=9.32;p.coyote=p.jumpBuffer=0;p.planted=false;
                }
                if(p.jumpBuffer>0)p.jumpBuffer--;
                double heading=circuit==null?0:circuit.bearing(p);
                double dx=p.dx*cos(heading)+p.dz*sin(heading),dz=p.dz*cos(heading)-p.dx*sin(heading);
                double len=hypot(dx,dz),speed=(p.run?8.:6.)/max(1,len);
                if(len>.01&&p.air==0){
                    double yaw=atan2(-dx,-dz),turn=yaw-p.facing;
                    p.facing=p.bumpGuard>4?p.facing+clamp(atan2(sin(turn),cos(turn)),.36):yaw;
                }
                double response=p.air>0?.045:p.planted?(len>.01?.52:.64):.21;
                // Keep some momentum during the catch step, then return steering.
                if(p.brace>0&&p.planted)response*=1-.64*p.brace/6.;
                p.vx+=(dx*speed-p.vx)*response;p.vz+=(dz*speed-p.vz)*response;
                if(p.air>0)p.air--;
            }else{
                p.vx*=p.planted?.70:.976;p.vz*=p.planted?.70:.976;
                if(!p.planted)p.down=max(2,p.down);
            }
            if(circuit!=null){circuit.advance(p,oldX,oldY,oldZ);return;}
            int before=(int)round(-p.z/6);
            if(p.planted&&p.vy<=0){
                if(section(before)==9)p.x+=ferry(before,elapsed)-ferry(before,elapsed-1);
                if(section(before)==16&&p.dist(center(before),-6*before)<=2.18){
                    // The clock dial carries a standing runner around its centre.
                    double angle=(before%2==0?1:-1)*.044;
                    double dx=p.x-center(before),dz=p.z+6*before;
                    p.x+=dx*(cos(angle)-1)+dz*sin(angle);
                    p.z+=dz*(cos(angle)-1)-dx*sin(angle);
                }
            }
            if(section(before)==12&&p.y>=-.15){
                double taper=before%5==4&&p.z+6*before<.75?.43:1;
                p.x+=wind(before)*(.148+.017*stage(before))*(p.planted?1:1.16)*taper;
            }
            if(fork(before)&&p.down==0){
                int k=before%5,type=combo(before);
                if(level==9&&p.planted&&p.x*goldSide(before)>0&&p.y>.12)
                    p.x+=.66*(sin(elapsed*.072+before)-sin((elapsed-1)*.072+before));
                if(level==10&&k%2==1&&p.planted&&abs(p.x-lowX(before))<1.62&&abs(p.z+6*before)<1.45){p.vy=11.15;p.planted=false;}
                if(p.x*goldSide(before)>0&&p.y>.12&&p.vz<0&&(p.planted||k==4||k==3&&p.y>=highY(before))){
                    // Carry the launch through the downhill jump. End it at the flat merge.
                    double gain=k==3?1.26:k==4?1.56:1.12;
                    p.z+=p.vz*(gain-1)/HZ;
                }else if(level!=10&&level!=11&&abs(p.x-lowX(before))<lowWidth(before)*.5){
                    if((type==0&&k>=3||type==2&&k==4)&&p.z+6*before> -1.4)p.x+=goldSide(before)*.121;
                }
            }
            p.x+=p.vx/HZ;p.z+=p.vz/HZ;
            if(p.planted&&p.down==0)p.travel+=hypot(p.vx,p.vz)/HZ;
            double floor=floorAt(p.x,p.z);
            int i=(int)round(-p.z/6);
            if(level!=5&&i>=1&&i<=tiles&&floor> -3){
                if(section(i)==10&&i%5%2==1&&p.dist(hoop(i+1),-6*i-1.05)<1.59&&p.y>=floor-.14&&p.y<floor+.26&&p.vy<=0&&p.down==0)p.vy=11.65;
                if(level==1&&p.y<=floor+.2)p.x-=angle[i]*.31;
                if(i%5!=0&&p.down==0&&p.y<floor+.25){
                    boolean pad=(level==3||level==8)&&i%3==0||level==0&&i>9&&i%4==3;
                    if(pad&&p.dist(center(i),-6*i)<1.25&&p.vy<=0)p.vy=10.5;
                    if(level==1&&i>9&&i%3==0&&abs(p.x)<1.3)p.z-=.14;
                    if(level==4||level==7){
                        double line=level==7?fastLane(i):lane(i);
                        boolean spring=level==7?i%4==3:i%3==2;
                        if(spring&&p.dist(line,-6*i)<1.4&&p.vy<=0)p.vy=11;
                        if(!spring&&(level==7||i%3==1)&&abs(p.x-line)<1.48)p.z-=level==7?.21:.17;
                    }
                }
            }
            p.vy-=(p.vy>0?20.6:25.4)/HZ;
            p.y+=p.vy/HZ;
            // Remember actual airborne passage through the rotor plane. A side
            // approach or mistimed jump ahead of the axle gets no assistance.
            if(level==0&&p.z<oldZ&&p.y>=.69&&oldY>=.69){
                for(var a:obstacles){
                    double z=(double)a[4];
                    if(oldZ>=z&&p.z<=z){
                        p.clearedAt=clock;p.clearedBar=(int)z;break;
                    }
                }
            }
            if(level==10)scoreLoops(p,oldX,oldY,oldZ);
            floor=barFloor(p,oldY,floor);
            // A higher platform must be reached by jumping. No magnetic snap
            // from the side or after missing the lip.
            boolean grounded=p.y<=floor&&oldY>=floor-(level>=9?.16:.95)&&p.vy<=0;
            if(grounded){
                if(!p.planted){
                    p.contactSpeed=-p.vy;p.landAt=clock;
                }
                p.y=floor;
                p.vy=0;
                if(level!=5&&i>=1&&i<=tiles){
                    p.progress=max(p.progress,i);
                    if(i%5!=0&&level==3&&!p.practice&&sink[i]==0)sink[i]=1;
                }
            }
            p.planted=grounded;
            p.coyote=grounded?2:max(0,p.coyote-1);
            if(p.y< -3.35){fall(p);return;}
            if(!p.onBar&&p.guard==0)for(Object[] a:obstacles)if(strike(p,a,oldX,oldY,oldZ))break;
            if(level!=5&&p.z<=1-span&&p.z>=-span-4&&abs(p.x)<6.5&&p.y>=-.15){
                p.finished=elapsed;
                if(!p.practice)p.score+=max(1,20-finishers++)*5;
            }
        }
        void tick(){
            course();
            prepareHazards();
            for(Player p:people.values())if(p.active()){
                if(p.body!=null)p.body.step(this,clock);else run(p);
            }
            contacts();
            for(Player p:people.values())if(p.active())checkpoint(p);
            long active=people.values().stream().filter(p->p.active()&&!p.practice).count();
            if(elapsed<limit&&active>(level==5?1:0))return;
            for(Player p:people.values())if(!p.out&&!p.practice&&p.finished==0)p.score+=level==5?100:p.progress*3;
            if(mode==1){
                var order=people.values().stream().filter(p->!p.out&&!p.waiting)
                    .sorted(Comparator.comparingInt((Player p)->level==5?(p.finished==0?Integer.MIN_VALUE:-p.finished):(p.finished==0?limit+tiles+1-p.progress:p.finished))).toList();
                int keep=round>=2?1:max(2,(order.size()+1)/2);
                for(int j=keep;j<order.size();j++)order.get(j).out=true;
                if(round>=2||order.size()<=1){finish(order.isEmpty()?"比赛结束":order.get(0).name+" · 最后胜者");return;}
            }
            if(round==2){
                if(mode==2){
                    int[] points={0,0};
                    for(Player p:people.values())points[p.team]+=p.score;
                    finish((points[0]==points[1]?"平局":points[0]>points[1]?"蓝队胜利":"橙队胜利")+" · "+points[0]+" : "+points[1]);
                }else ranked();
                return;
            }
            level=(level+1)%pack.get("scenes").size();round++;
            if(mode==2){
                int[] count={0,0};
                for(Player p:people.values())if(!p.practice)count[p.team]++;
                for(Player p:people.values())if(p.practice){p.team=count[0]<=count[1]?0:1;count[p.team]++;}
            }
            begin();announce("第 "+(round+1)+" 轮");
        }
    }

    class Move {
        class Load {
            int team,id;
            int turning;
            double x,z,yaw,w,d,homeX,homeZ,homeAngle,tilt;
            boolean done;
            Set<Long> hands=new LinkedHashSet<>();
            Load(int team,int i){
                this.team=team;this.id=i;x=homeX=i==0?0:i%2==0?-3.5:3.5;z=homeZ=i<3?5:7.53;
                w=i==0?3.62:1;d=i==0?1.13:1;
            }
            double rx(){return (abs(cos(yaw))*w+abs(sin(yaw))*d)/2;}
            double rz(){return (abs(sin(yaw))*w+abs(cos(yaw))*d)/2;}
            boolean valid(){
                return !blocked(x,z,rx(),rz())&&!(abs(z)<.34+rz()&&abs(x-gate)<rx()+1.2);
            }
            void step(){
                if(!done&&hands.size()>=(id==0?2:1)){
                    double ax=0,az=0,spin=0;
                    for(long uid:hands){
                        Player p=people.get(uid);
                        ax+=p.dx;az+=p.dz;
                        spin+=(p.z-z)*p.dx-(p.x-x)*p.dz;
                    }
                    double ox=x,oz=z,old=yaw;
                    if(turning>0){yaw+=PI/24;turning--;}
                    else yaw+=clamp(spin*.075,.105);
                    if(!valid())yaw=old;
                    x+=ax*.15/hands.size();if(!valid())x=ox;
                    z+=az*.15/hands.size();if(!valid())z=oz;
                    if(level==3&&id==0){
                        tilt=clamp(tilt*.89+spin*.05,.7);
                        if(abs(tilt)>.52){
                            x=homeX;z=homeZ;yaw=homeAngle;tilt=0;hands.clear();announce("仪器倾倒，请两人同步转向");return;
                        }
                    }
                    if(abs(z)>1.7+rz()){homeX=x;homeZ=z;homeAngle=yaw;}
                    if(z<-6-rz()&&abs(x)<5){
                        done=true;
                        for(long uid:hands)people.get(uid).score+=10;
                        hands.clear();announce("送达！ +10");
                    }
                }
                if(!done)prop("m"+team+"-"+id,id==0?"load"+level:"crate",x,.57+floorHeight(x,z),z,w,1,d,yaw,tilt);
            }
        }
        int teams;
        double gate;
        final List<Load> loads=new ArrayList<>();
        void begin(){
            loads.clear();teams=max(1,(people.size()+3)/4);
            int i=0;
            for(Player p:people.values()){p.team=i++%teams;spawn(p);}
            for(int team=0;team<teams;team++)for(int k=0;k<5;k++)loads.add(new Load(team,k));
        }
        double floorHeight(double x,double z){
            return level==0&&abs(x)<1.65&&z>=2.34&&z<=4.34?.08*(1+floor((4.34-z)/.5)):0;
        }
        void spawn(Player p){p.x=(p.slot%4-1.5)*1.35;p.z=6.5;}
        void late(Player p){
            int[] sizes=new int[teams];
            for(Player a:people.values())if(!a.waiting)sizes[a.team]++;
            int t=0;for(int j=1;j<teams;j++)if(sizes[j]<sizes[t])t=j;
            if(sizes[t]<4){p.team=t;p.waiting=false;spawn(p);}
        }
        Load held(Player p){for(Load l:loads)if(l.hands.contains(p.id))return l;return null;}
        void release(Player p,boolean lost){
            Load l=held(p);if(l==null)return;
            l.hands.remove(p.id);
            if(lost){l.x=l.homeX;l.z=l.homeZ;l.yaw=l.homeAngle;l.tilt=0;l.hands.clear();}
        }
        void grab(Player p){
            if(held(p)!=null){release(p,false);return;}
            double min=1.48;Load pick=null;
            for(Load l:loads)if(!l.done&&l.team==p.team&&l.hands.size()<(l.id==0?4:1)){
                double d=p.dist(l.x,l.z)-l.w*.45;
                if(d<min){min=d;pick=l;}
            }
            if(pick!=null){pick.hands.add(p.id);p.flash(pick.id==0&&pick.hands.size()<2?"还需一位队友":"已抓取");}
        }
        void rotate(Player p){
            var load=held(p);
            if(load==null||load.id!=0||load.hands.size()<2||load.turning>0)return;
            load.turning=12;
        }
        void tick(){
            double proposed=sin(elapsed*.033)*2.94;
            boolean obstructed=false;
            for(Load item:loads)if(!item.done&&abs(item.z)<item.rz()+.36&&abs(item.x-proposed)<item.rx()+1.2)obstructed=true;
            if(!obstructed)gate=proposed;
            prop("door","gate",gate,.52,0,2.4,.7,.47,0,0);
            for(Player p:people.values())if(p.active()){
                double x=p.x,z=p.z;
                Load l=held(p);
                walk(p,l==null?5.4:3.88,true);
                if(abs(p.z)<.53&&abs(p.x-gate)<1.5||l!=null&&p.dist(l.x,l.z)>l.w*.5+1.36){p.x=x;p.z=z;}
                p.y=floorHeight(p.x,p.z);
            }
            int[] arrived=new int[teams];
            for(Load l:loads){l.step();if(l.done)arrived[l.team]++;}
            for(int i=0;i<teams;i++)if(arrived[i]==5){finish(teams==1?"五件全部送达":"第 "+(i+1)+" 队率先完成");return;}
            if(elapsed>=limit)finish("各队送达数 "+Arrays.toString(arrived));
        }
    }


    class Orbit {
        final Set<Integer> done=new HashSet<>();
        final List<Player> bodies=new ArrayList<>();
        int alarm,danger,nextSabotage,meetingAfter,pass,passes;
        String reason="";
        final JsonNode stations(){return pack.get("stations");}
        void begin(){
            alarm=-1;nextSabotage=HZ*10;meetingAfter=HZ*9;done.clear();bodies.clear();
            var roster=new ArrayList<>(people.values());Collections.shuffle(roster,rng);
            int count=roster.size()<8?1:roster.size()<12?2:3;
            // The extended vessel has twice as many stations per circuit.
            pass=1;passes=max(2,(8*(count+1)+stations().size()-1)/stations().size());
            int seat=0;
            for(Player player:people.values())player.slot=seat++;
            for(int i=0;i<roster.size();i++){
                Player p=roster.get(i);p.bad=i<count;p.cool=HZ*10;
                double angle=2*PI*p.slot/roster.size();
                if(roster.size()%2==0)angle-=PI/roster.size()*sin(angle*.5);
                double radius=max(2.5,roster.size()*.207);
                p.x=sin(angle)*radius;p.z=cos(angle)*radius;p.facing=angle;
                p.vx=p.vz=p.travel=0;
            }
        }
        void disconnected(Player p,boolean leave){
            p.task=-1;p.vx=p.vz=0;
            if(!leave)return;
            if(phase.equals("meeting")){
                for(Player a:people.values())if(a.vote==p.id)a.vote=-1;
            }
            win();
            if(phase.equals("meeting"))resolveIfReady();
        }
        static final double RADIUS=.55;
        record Bulkhead(double x,double z,double halfX,double halfZ,boolean opaque){}
        // Sectors accelerate queries only. Walkable space is the union of
        // the same authored polygons used to draw the pressure deck.
        record Footprint(double[] x,double[] z) {
            boolean contains(double px,double pz){
                boolean inside=false;
                for(int i=0,j=x.length-1;i<x.length;j=i++){
                    if((z[i]>pz)!=(z[j]>pz)&&px<x[i]+(x[j]-x[i])*(pz-z[i])/(z[j]-z[i]))
                        inside=!inside;
                }
                return inside;
            }
        }
        record Sector(Footprint[] floor,Bulkhead[] nearby){
            boolean contains(double x,double z){
                for(var area:floor)if(area.contains(x,z))return true;
                return false;
            }
        }
        final Map<Integer,Sector> deck=new HashMap<>();
        int sectorKey(int x,int z){return (x<<16)|(z&65535);}
        void indexDeck(){
            // Only inspect obstacles in reach of the current sector. Eight metres
            // covers sight checks as well as player movement across the seams.
            var scene=pack.path("scenes").path(0);
            var partitions=new HashMap<Integer,ArrayList<Footprint>>();
            for(int i=0;i<scene.path("cells").size();i++){
                var poly=scene.path("polygons").path(i);
                var cell=scene.path("cells").get(i);
                double[] xs,zs;
                if(poly.size()>=3){
                    xs=new double[poly.size()];zs=new double[poly.size()];
                    for(int k=0;k<xs.length;k++){
                        xs[k]=poly.get(k).get(0).asDouble();
                        zs[k]=poly.get(k).get(1).asDouble();
                    }
                }else{
                    double x=cell.get(0).asDouble(),z=cell.get(1).asDouble();
                    xs=new double[]{x-5,x+5,x+5,x-5};zs=new double[]{z-5,z-5,z+5,z+5};
                }
                var area=new Footprint(xs,zs);
                var bx=Arrays.stream(xs).summaryStatistics();
                var bz=Arrays.stream(zs).summaryStatistics();
                for(int u=(int)round(bx.getMin()/10);u<=round(bx.getMax()/10);u++)
                    for(int v=(int)round(bz.getMin()/10);v<=round(bz.getMax()/10);v++)
                        partitions.computeIfAbsent(sectorKey(u,v),k->new ArrayList<>()).add(area);
            }
            for(var entry:partitions.entrySet()){
                int key=entry.getKey(),x=(key>>16)*10,z=(short)key*10;
                var nearby=new ArrayList<Bulkhead>();
                for(var b:scene.path("bounds")){
                    double u=b.get(0).asDouble(),v=b.get(1).asDouble(),w=b.get(2).asDouble()*.5,d=b.get(3).asDouble()*.5;
                    if(abs(u-x)<=13+w&&abs(v-z)<=13+d)
                        nearby.add(new Bulkhead(u,v,w,d,b.path(4).asDouble(3)>=1.5));
                }
                deck.put(key,new Sector(entry.getValue().toArray(Footprint[]::new),nearby.toArray(Bulkhead[]::new)));
            }
        }
        Sector sector(double x,double z){return deck.get(sectorKey((int)round(x/10),(int)round(z/10)));}
        boolean clear(Player p,double x,double z){
            Sector at=sector(x,z);
            if(at==null||!at.contains(x,z))return false;
            for(var b:at.nearby){
                if(abs(x-b.x)<b.halfX+RADIUS&&abs(z-b.z)<b.halfZ+RADIUS)return false;
            }
            for(Player a:people.values())if(a!=p&&!a.waiting&&!a.out){
                double d=a.dist(x,z);
                if(d<2*RADIUS&&d<a.dist(p.x,p.z))return false;
            }
            return true;
        }
        void run(Player p){
            double len=hypot(p.dx,p.dz),scale=4.45/max(1,len);
            double oxv=p.vx,ozv=p.vz;
            double gain=len<.01?.55:.41;
            p.vx+=(p.dx*scale-p.vx)*gain;p.vz+=(p.dz*scale-p.vz)*gain;
            if(hypot(p.vx,p.vz)<.04)p.vx=p.vz=0;
            double x=p.x,z=p.z;
            double dx=p.vx/HZ,dz=p.vz/HZ;
            if(clear(p,x+dx,z))p.x+=dx;else p.vx=0;
            if(clear(p,p.x,z+dz))p.z+=dz;else p.vz=0;
            // Slide along the lip of a recessed cabinet instead of snagging a shoulder.
            if(x==p.x&&z==p.z&&len>.1){
                for(int i=1;i<=4;i++){
                    double side=.13*i;
                    double ox=abs(dz)>abs(dx)?-copySign(side,x-10*rint(x/10)):0;
                    double oz=ox==0?-copySign(side,z-10*rint(z/10)):0;
                    if(clear(p,x+dx+ox,z+dz+oz)&&clear(p,x+ox,z+oz)&&clear(p,x+ox/i,z+oz/i)){
                        p.x+=ox/i;p.z+=oz/i;break;
                    }
                }
            }
            p.travel+=hypot(p.x-x,p.z-z);
            double speed=hypot(p.vx,p.vz);
            p.accel=.66*p.accel+.34*(speed-hypot(oxv,ozv));
            p.bank=.64*p.bank+.36*(oxv*p.vz-ozv*p.vx)/6;
            if(len>.05)p.facing=speed>.6?atan2(-p.vx,-p.vz):atan2(-p.dx,-p.dz);
        }
        int nearby(Player p){
            for(int i=0;i<stations().size();i++){
                var s=stations().get(i);
                if(p.dist(s.get(1).asDouble(),s.get(2).asDouble())<2)return i;
            }
            return -1;
        }
        boolean visible(Player p,Player a){
            return !a.out&&inSight(p,a);
        }
        // Test the sight segment against each wall on X, Z and the segment normal.
        // Sampling along the line missed corners and scanned all walls up to 24 times.
        boolean inSight(Player p,Player a){
            double dx=a.x-p.x,dz=a.z-p.z,range=alarm==1&&!p.bad?2.8:8;
            if(dx*dx+dz*dz>range*range)return false;
            Sector at=sector(p.x,p.z);
            if(at==null)return false;
            for(var wall:at.nearby){
                if(!wall.opaque)continue;
                double x=p.x+a.x-2*wall.x,w=2*wall.halfX;
                if(abs(x)>w+abs(dx))continue;
                double z=p.z+a.z-2*wall.z,d=2*wall.halfZ;
                if(abs(z)>d+abs(dz))continue;
                if(abs(x*dz-z*dx)<=w*abs(dz)+d*abs(dx))return false;
            }
            return true;
        }
        Player target(Player p){
            if(!p.bad||p.cool>0)return null;
            double range=1.9;
            Player closest=null;
            for(Player a:people.values())if(!a.bad&&a.active()){
                double d=p.dist(a.x,a.z);
                if(d<range&&visible(p,a)){closest=a;range=d;}
            }
            return closest;
        }
        Player reportable(Player p){
            double range=2.5;
            Player closest=null;
            for(Player a:bodies){
                double d=p.dist(a.x,a.z);
                if(d<range&&inSight(p,a)){closest=a;range=d;}
            }
            return closest;
        }
        void markers(Player p,Map<String,Object> m){
            var seen=new ArrayList<Map<String,Object>>();
            var local=new ArrayList<Object[]>();
            var models=pack.path("models");
            for(Player a:bodies)if(inSight(p,a)){
                seen.add(Map.of("id",a.id,"slot",a.slot,"name",a.name,"x",q(a.x),"z",q(a.z)));
                if(models.has("beacon"))local.add(new Object[]{"body"+a.id,"beacon",q(a.x),0,q(a.z),1,1,1,0,0});
            }
            // Status markers are public. Never add bodies to the shared room props.
            for(int i=0;i<stations().size();i++){
                String kind=i==alarm?"warning":done.contains(i)?"checked":null;
                if(kind==null||!models.has(kind))continue;
                var s=stations().get(i);
                local.add(new Object[]{"station"+i+kind,kind,s.get(1).asDouble(),0,s.get(2).asDouble(),1,1,1,0,0});
            }
            m.put("props",local);m.put("bodies",seen);
            var victim=reportable(p);
            var candidate=target(p);
            m.put("report",victim==null?0:victim.id);m.put("target",candidate==null?0:candidate.id);
        }
        void describe(Player p,Map<String,Object> m){
            m.put("role",p.out?"已出局":p.bad?"潜伏者":"科研员");
            if(p.out){
                m.put("tasks",List.of());m.put("alarm",-1);m.put("near",-1);m.put("work","");m.put("danger",0);
                return;
            }
            m.put("pass",pass);m.put("passes",passes);
            m.put("tasks",done);m.put("alarm",alarm);m.put("near",nearby(p));
            m.put("danger",alarm<0?0:(danger+19)/20);
            m.put("work",p.task<0?"":taskPrompt(p));
            if(p.task>=0){
                int kind=challenge(p),age=elapsed-p.started;
                int fill=kind==1?2*progress(p):min(100,100*age/(kind==0?80:14));
                m.put("console",Map.of("kind",kind,"stage",p.stage,"fill",fill,
                    "ready",kind==1?fill>=40&&fill<=80:fill==100));
            }
            m.put("meetings",2-p.meetingUses);m.put("meetingCool",max(0,(meetingAfter-elapsed+19)/HZ));
            if(p.bad){
                m.put("cool",(p.cool+19)/HZ);m.put("sabotage",max(0,(nextSabotage-elapsed+19)/HZ));
                m.put("allies",people.values().stream().filter(a->a.bad).map(a->a.id).toList());
            }
            if(phase.equals("meeting")){
                int voters=0,votes=0;
                for(Player a:people.values())if(!a.waiting&&!a.out){voters++;if(a.vote>=0)votes++;}
                m.put("reason",reason);m.put("chat",chat);m.put("voted",p.vote>=0);
                m.put("votes",votes);m.put("voters",voters);
            }else markers(p,m);
        }
        void action(Player p,String op){
            int at=nearby(p);
            switch(op){
                case "cancel"->p.task=-1;
                case "use"->{
                    if(at<0){p.flash("靠近发光终端");return;}
                    if(at==alarm){alarm=-1;announce("故障已排除");win();}
                    else if(!p.bad&&!done.contains(at)){
                        if(p.task!=at){p.task=at;p.stage=0;p.started=elapsed;}
                        else calibrate(p);
                    }else p.flash(p.bad?"模拟操作":"终端已校准");
                }
                case "sabotage"->{
                    if(p.bad&&alarm==-1&&elapsed>=nextSabotage){
                        alarm=new int[]{1,4,2,8,9,10,15}[rng.nextInt(7)];danger=HZ*50;nextSabotage=elapsed+HZ*65;
                        for(Player a:people.values())if(a.task==alarm)a.task=-1;
                    }
                }
                case "dive"->{
                    Player victim=target(p);
                    if(victim==null)return;
                    victim.out=true;victim.stop();victim.task=-1;bodies.add(victim);
                    p.cool=HZ*22;win();
                }
                case "meeting","report"->{
                    Player victim=reportable(p);
                    if(victim!=null)reason=p.name+" 报告了 "+victim.name+" 的失联信标";
                    else{
                        if(op.equals("report")){p.flash("附近没有失联信标");return;}
                        if(p.meetingUses>=2||elapsed<meetingAfter||alarm==4){p.flash("会议暂不可用");return;}
                        p.meetingUses++;reason=p.name+" 发起会议";
                    }
                    phase="meeting";meetingLeft=HZ*42;chat.clear();chat.add(reason);bodies.clear();
                    for(Player a:people.values()){a.vote=-1;a.stop();a.vx=a.vz=0;a.task=-1;a.fx=0;}
                }
            }
        }
        // Three short timing challenges: sampling, energy allocation and maintenance.
        int challenge(Player p){return (p.task+pass-1)%3;}
        int progress(Player p){return (elapsed-p.started)%50;}
        String taskPrompt(Player p){
            int age=elapsed-p.started;
            return switch(challenge(p)){
                case 0 -> age<80?"样本分析 "+age*100/80+"% · 保持在终端旁":"样本就绪 · E 提交";
                case 1 -> "能源调配 "+progress(p)*2+"% · 40–80% 按 E";
                default -> "管道检修 "+p.stage+"/3 · "+(age<14?"等待冷却":"E 拧紧");
            };
        }
        void calibrate(Player p){
            int age=elapsed-p.started;
            if(challenge(p)==0&&age<80){p.flash("分析中");return;}
            if(challenge(p)==1&&(progress(p)<20||progress(p)>40)){
                p.flash(progress(p)<20?"稍早 · 等待绿区":"错过 · 下一轮再试");return;
            }
            if(challenge(p)==2){
                if(age<14){p.flash("阀门冷却中");return;}
                p.started=elapsed;
                if(++p.stage<3){p.flash("已锁定 "+p.stage+" / 3");return;}
            }
            int station=p.task;
            if(done.add(station)){p.score++;p.flash("完成");}
            for(Player a:people.values())if(a.task==station)a.task=-1;
            win();
        }
        void discuss(Player p,JsonNode b,String op){
            if(!p.active())return;
            if(op.equals("say")&&clock-p.lastMessage>10){
                String line=b.path("text").asText().strip().replaceAll("[\\p{Cntrl}]"," ");
                if(line.isEmpty()||line.length()>100)return;
                p.lastMessage=clock;chat.add(p.name+" · "+line);if(chat.size()>20)chat.remove(0);
            }
            if(op.equals("vote")&&p.vote<0){
                long id=b.path("id").asLong(-1);
                Player nominee=people.get(id);
                // A disconnected seat stays eligible for the entire reconnect window.
                if(id==0||nominee!=null&&!nominee.waiting&&!nominee.out)p.vote=id;
                resolveIfReady();
            }
        }
        void resolveIfReady(){
            if(people.values().stream().allMatch(a->a.out||a.waiting||a.vote>=0))countVotes();
        }
        void countVotes(){
            Map<Long,Integer> votes=new HashMap<>();
            for(Player a:people.values())if(!a.waiting&&!a.out)votes.merge(max(0L,a.vote),1,Integer::sum);
            int best=0;long winner=0;
            for(var v:votes.entrySet()){
                if(v.getValue()>best){best=v.getValue();winner=v.getKey();}
                else if(v.getValue()==best)winner=0;
            }
            Player target=people.get(winner);
            if(target!=null){target.out=true;announce(target.name+" 被投出");}else announce("无人被投出");
            for(Player a:people.values())if(a.bad)a.cool=max(a.cool,HZ*6);
            meetingAfter=elapsed+HZ*22;phase="play";win();
        }
        void win(){
            int spies=0,crew=0;
            for(Player a:people.values())if(!a.waiting&&!a.out){if(a.bad)spies++;else crew++;}
            if(spies==0)finish("科研员胜利");
            else if(spies>=crew||elapsed>=limit||alarm>=0&&danger<=0)finish("潜伏者胜利");
            else if(done.size()==stations().size()&&alarm<0){
                if(pass==passes)finish("科研员胜利");
                else{
                    pass++;done.clear();
                    announce("开始第 "+pass+" / "+passes+" 轮校准");
                }
            }
        }
        void tick(){
            for(Player p:people.values())if(p.active()){
                run(p);
                if(p.task>=0&&(p.task!=nearby(p)||done.contains(p.task)))p.task=-1;
                if(p.task>=0&&p.dx==0&&p.dz==0){
                    var terminal=stations().get(p.task);
                    if(p.dist(terminal.get(1).asDouble(),terminal.get(2).asDouble())<.68)continue;
                    p.facing=atan2(p.x-terminal.get(1).asDouble(),p.z-terminal.get(2).asDouble());
                }
            }
            if(alarm>=0)danger--;
            win();
        }
    }
}
