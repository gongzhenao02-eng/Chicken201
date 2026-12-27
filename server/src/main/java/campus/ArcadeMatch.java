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
        int bumpGuard;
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
        if(game.equals("rush")){rush.radius=11;rush.course();}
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
            p.shoveX*=.64;p.shoveZ*=.64;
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
                    if(p.body!=null){
                        row.put("hit",p.hitAt);row.put("rag",p.body.snapshot());
                        row.put("rise",p.body.rise);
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
            m.put("courseTick",elapsed);
            m.put("cool",me.cool);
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
        final double[] angle=new double[10];
        final int[] sink=new int[10];
        int finishers;
        double radius;
        void begin(){
            Arrays.fill(angle,0);Arrays.fill(sink,0);
            finishers=elapsed=0;props.clear();radius=11;
            if(mode==1&&round==2)level=5;
            for(Player p:people.values())if(!p.out){p.reset();spawn(p);}
            course();
        }
        void spawn(Player p){
            p.x=(p.slot%4-1.5)*1.55;p.z=2-(p.slot/4)*1.15;
            p.body=null;p.bumpGuard=0;p.shoveX=p.shoveZ=0;
            p.guard=20;p.y=p.vy=p.vx=p.vz=p.spin=p.travel=0;
            p.planted=true;p.rebounced=false;p.coyote=2;p.air=p.jumpBuffer=p.hitAt=p.landAt=0;
        }
        void action(Player p,String op){
            if(op.equals("jump")){
                if(p.down>0){
                    if(p.body!=null){if(p.body.rise==0)p.body.quick=true;}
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
            if(level==5){
                radius=max(2.3,11-elapsed*.0063);
                prop("ring","ring",0,0,0,radius*2,1,radius*2,0,0);
                prop("arm","bar",0,.5,0,radius*2,.48,.55,elapsed*.04+elapsed*elapsed*.000017,0);
                if(elapsed>=240)prop("inner","bar",0,.38,0,radius*.94,.37,.43,PI/2-(elapsed-240)*.052,0);
                return;
            }
            int count=pack.get("tiles").asInt();
            for(int i=1;i<=count;i++){
                double z=-6*i,x=level==3?sin(i*1.73)*2:0;
                if(level==1){
                    double tilt=0;
                    for(Player p:people.values())if(p.active()&&abs(p.z-z)<2.75&&p.y<1.5)tilt-=p.x*.092;
                    angle[i]+=(clamp(tilt,.52)-angle[i])*.11;
                }
                if(sink[i]>0&&++sink[i]>90)sink[i]=0;
                double y=sink[i]>21?-min(4,(sink[i]-21)*.15):0;
                prop("d"+i,"deck",x,y,z,level==3?5.2:10,1,level==3?4.5:5.5,0,angle[i]);
                if(level==0&&i%2==0)prop("w"+i,"bar",0,.55,z,10,.46,.52,elapsed*sweep(i)+i,0);
                if(level==1&&i%3==2)prop("h"+i,"bar",sin(elapsed*.055+i)*3,.45,z,2.6,.76,.48,0,0);
                if(level==3&&i%3==0)prop("a"+i,"pad",x,.09,z,2.6,.19,2.6,0,0);
                if(level==2){
                    boolean cart=i%3==0;
                    double velocity=cart?-.056:.072;
                    prop("f"+i,cart?"cart":"fruit",sin(i+elapsed*velocity)*4,.65,z,1.65,1.34,1.36,0,cart?0:elapsed*.16);
                    if(i==5||i==8)prop("f"+(i+10),"fruit",sin(i+PI+elapsed*.072)*4,.65,z-1.5,1.65,1.34,1.36,0,-elapsed*.16);
                }
                if(level==4){
                    if(i%3==1)prop("b"+i,"belt",lane(i),.053,z,3,.09,5.21,0,0);
                    if(i%3==2)prop("a"+i,"pad",lane(i),.09,z,3,.19,3,0,0);
                    if(i%3==0)prop("h"+i,"bar",sin(elapsed*.09)*2,.52,z,5.9,.88,.4,0,0);
                }
            }
        }
        final List<Object[]> obstacles=new ArrayList<>();
        double floorAt(double x,double z){
            if(level==5)return hypot(x,z)<radius?0:-12;
            if(abs(x)<6.5&&(abs(z)<4||abs(z+60)<4))return 0;
            int i=(int)round(-z/6);
            if(i<1||i>9||abs(z+i*6)>=(level==3?2.4:3.001))return -12;
            if(level==3)return abs(x-sin(i*1.73)*2)<2.62&&sink[i]<=21?0:-12;
            return abs(x)<5?tan(angle[i])*x:-12;
        }
        void topple(Player p,double power){
            p.axis=atan2(p.vx,p.vz)-p.facing;
            p.spin=3.2+.99*power;p.hitAt=clock;p.rebounced=false;
            p.guard=28;p.down=14;p.bumpGuard=34;
            p.air=p.coyote=p.jumpBuffer=0;p.planted=false;
            p.body=new RushBody(p);
        }
        void push(Player p,double nx,double nz,double depth,double impulse,double speed){
            p.x+=nx*depth;p.z+=nz*depth;
            p.vx+=nx*impulse;p.vz+=nz*impulse;
            if(p.body!=null)p.body.translate(nx*depth,nz*depth,nx*impulse,nz*impulse);
            else{
                p.shoveX=clamp(p.shoveX+nx*(depth*2+impulse*.094),1);
                p.shoveZ=clamp(p.shoveZ+nz*(depth*2+impulse*.094),1);
                if(p.down==0&&p.bumpGuard==0&&speed>12.8){
                    double kick=min(5.35,speed*.29);
                    p.vx=nx*kick+p.vx*.16;p.vz=nz*kick+p.vz*.16;
                    p.vy=max(2.65,kick*.72);
                    topple(p,kick);p.flash("撞倒");
                }
            }
        }
        // Resolve chains with several small projections. Practice players cannot
        // interfere with ranked participants. Stepping above a fallen runner is legal.
        void contacts(){
            var players=people.values().stream().filter(Player::active).toList();
            for(int pass=0;pass<5;pass++)for(int i=0;i<players.size();i++)for(int k=i+1;k<players.size();k++){
                Player a=players.get(i),b=players.get(k);
                if(a.practice!=b.practice)continue;
                double dx=a.x-b.x,dz=a.z-b.z;
                double dy=a.y-b.y;
                double overlap=dy>0?(b.body==null?1.87:.73)-dy:(a.body==null?1.87:.73)+dy;
                if(overlap<=0)continue;
                double width=(a.body!=null||b.body!=null?1.12:1.005)*min(1,sqrt(overlap*1.55));
                double dist=hypot(dx,dz);
                if(dist>=width)continue;
                double x=dist<.0001?1:dx/dist,z=dist<.0001?0:dz/dist;
                double speed=max(0,(b.vx-a.vx)*x+(b.vz-a.vz)*z);
                double force=speed*.56,depth=(width-dist)*.49;
                double hit=pass==0?speed:0;
                push(a,x,z,depth,force,hit);push(b,-x,-z,depth,force,hit);
            }
        }
        void fall(Player p){
            p.body=null;
            if(level==5){
                p.finished=elapsed;p.score+=elapsed/20;
                return;
            }
            spawn(p);p.z=-p.check*6;
            if(level==3){p.x=p.check==0?0:sin(p.check*1.73)*2;sink[p.check]=0;}
            p.down=8;p.guard=32;
        }
        double lane(int i){return i<=3?0:i<=6?-1.95:1.95;}
        double sweep(int index){return switch(index){case 4->-.066;case 6->.078;case 8->-.085;default->.055;};}

        // Transfer the local surface velocity to a runner, including the tangential
        // velocity of an arm. Sweep in substeps so fast tips cannot skip a player.
        boolean strike(Player p,Object[] a,double oldX,double oldY,double oldZ){
            String kind=(String)a[1],key=(String)a[0];
            if(!kind.equals("bar")&&!kind.equals("fruit")&&!kind.equals("cart"))return false;
            double cx=(double)a[2],cz=(double)a[4],yaw=(double)a[8],delta=0,shift=0;
            double w=(double)a[5]/2,d=(double)a[7]/2,top=(double)a[3]+(double)a[6]/2;
            if(abs(p.z-cz)>w+d+1.3||min(p.y,oldY)>top||max(oldY,p.y)<-.45)return false;
            if(key.equals("inner"))delta=-.052;
            else if(key.equals("arm"))delta=.04+(elapsed*2-1)*.000017;
            else{
                int i=Integer.parseInt(key.substring(1));
                if(key.startsWith("w"))delta=sweep(i);
                else if(level==2)shift=cx-sin(i%10+(i>10?PI:0)+(elapsed-1)*(kind.equals("cart")?-.056:.072))*4;
                else if(level==1)shift=cx-sin((elapsed-1)*.055+i)*3;
                else shift=cx-sin((elapsed-1)*.09)*2;
            }
            for(int part=1;part<=4;part++){
                double f=1-part*.25,y=p.y+(oldY-p.y)*f;
                if(y>top||y<-.45)continue;
                double x=p.x+(oldX-p.x)*f-cx+shift*f,z=p.z+(oldZ-p.z)*f-cz;
                double r=yaw-delta*f,c=cos(r),s=sin(r);
                double u=x*c-z*s,v=x*s+z*c;
                if(abs(u)>w+.22||abs(v)>d+.22)continue;
                double sx=(shift+z*delta)*HZ,sz=-x*delta*HZ;
                double dx=sx-p.vx,dz=sz-p.vz;
                boolean side=w-abs(u)<d-abs(v);
                double nx=side?c:s,nz=side?-s:c;
                double sign=copySign(1,side?u:v);
                if(abs(side?u:v)<.07)sign=copySign(1,dx*nx+dz*nz);
                nx*=sign;nz*=sign;
                double closing=max(0,dx*nx+dz*nz);
                double power=min(10.6,3.85+.62*closing+.18*hypot(sx,sz));
                p.vx=nx*power+clamp(.16*sx+.13*p.vx,1.9);
                p.vz=nz*power+clamp(.16*sz+.13*p.vz,1.9);
                p.vy=2.7+power*.39;topple(p,power);
                p.flash("碰撞");return true;
            }
            return false;
        }
        void run(Player p){
            final double oldX=p.x,oldY=p.y,oldZ=p.z;
            if(p.down==0){
                p.spin=0;p.hitAt=0;
                if(p.jumpBuffer>0&&p.coyote>0){
                    p.vy=8.55;p.coyote=p.jumpBuffer=0;p.planted=false;
                }
                if(p.jumpBuffer>0)p.jumpBuffer--;
                double len=hypot(p.dx,p.dz),speed=(p.run?8.:6.)/max(1,len);
                if(len>.01&&p.air==0)p.facing=atan2(-p.dx,-p.dz);
                double response=p.air>0?.045:p.planted?(len>.01?.52:.64):.21;
                p.vx+=(p.dx*speed-p.vx)*response;p.vz+=(p.dz*speed-p.vz)*response;
                if(p.air>0)p.air--;
            }else{
                p.vx*=p.planted?.70:.976;p.vz*=p.planted?.70:.976;
                if(!p.planted)p.down=max(2,p.down);
            }
            p.x+=p.vx/HZ;p.z+=p.vz/HZ;
            if(p.planted&&p.down==0)p.travel+=hypot(p.vx,p.vz)/HZ;
            double floor=-12;
            int i=(int)round(-p.z/6);
            if(level==5){
                if(hypot(p.x,p.z)<radius)floor=0;
            }else if(abs(p.x)<6.5&&(abs(p.z)<4||abs(p.z+60)<4))floor=0;
            else if(i>=1&&i<=9&&abs(p.z+i*6)<(level==3?2.4:3.001)){
                double cx=level==3?sin(i*1.73)*2:0;
                if(abs(p.x-cx)<(level==3?2.62:5)){
                    floor=angle[i]==0?0:tan(angle[i])*p.x;
                    if(level==3&&sink[i]>21)floor=-8;
                    if(level==3&&i%3==0&&floor==0&&p.dist(cx,-6*i)<1.25&&p.y<.25&&p.vy<=0&&p.down==0)p.vy=10.5;
                    if(level==1&&p.y<=floor+.2)p.x-=angle[i]*.31;
                    if(level==4&&p.down==0&&p.y<.23&&abs(p.x-lane(i))<1.48){
                        if(i%3==1)p.z-=.17;
                        if(i%3==2&&p.dist(lane(i),-6*i)<1.5&&p.vy<=0)p.vy=11;
                    }
                }
            }
            p.vy-=(p.vy>0?20.6:25.4)/HZ;
            p.y+=p.vy/HZ;
            boolean grounded=p.y<=floor&&oldY>=floor-.95&&p.vy<=0;
            if(grounded){
                if(!p.planted){
                    p.contactSpeed=-p.vy;p.landAt=clock;
                }
                p.y=floor;
                p.vy=0;
                if(level!=5&&i>=1&&i<=9){
                    p.check=max(p.check,i);
                    if(level==3&&sink[i]==0)sink[i]=1;
                }
            }
            p.planted=grounded;
            p.coyote=grounded?2:max(0,p.coyote-1);
            if(p.y< -3.35){fall(p);return;}
            if(p.guard==0)for(Object[] a:props)if(strike(p,a,oldX,oldY,oldZ))break;
            if(level!=5&&p.z<=-59&&p.z>=-64&&abs(p.x)<6.5&&p.y>=-.15){
                p.finished=elapsed;
                if(!p.practice)p.score+=max(1,20-finishers++)*5;
            }
        }
        void tick(){
            course();
            obstacles.clear();
            for(Object[] prop:props)if("bar".equals(prop[1])||"cart".equals(prop[1])||"fruit".equals(prop[1]))obstacles.add(prop);
            for(Player p:people.values())if(p.active()){
                if(p.body!=null)p.body.step(this,clock);else run(p);
            }
            contacts();
            long active=people.values().stream().filter(p->p.active()&&!p.practice).count();
            if(elapsed<limit&&active>(level==5?1:0))return;
            for(Player p:people.values())if(!p.out&&!p.practice&&p.finished==0)p.score+=level==5?100:p.check*3;
            if(mode==1){
                var order=people.values().stream().filter(p->!p.out&&!p.waiting)
                    .sorted(Comparator.comparingInt((Player p)->level==5?(p.finished==0?Integer.MIN_VALUE:-p.finished):(p.finished==0?limit+10-p.check:p.finished))).toList();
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
            level=(level+1)%6;round++;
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
