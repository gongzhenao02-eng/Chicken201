package campus;

import com.fasterxml.jackson.databind.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.zip.GZIPInputStream;

/** Plain Java runner. Produces identical deterministic input for the two renderer QA jobs. */
public class MatchChecks {
    static final ObjectMapper json=new ObjectMapper();
    static final List<JsonNode> records=new ArrayList<>();
    static final String[] names={"阿岚","周末","Kira","柚子","Drew","时雨","齐同学","Suki"};
    static ArcadeMatch create(String id,int mode,int level,int players)throws Exception{
        try(var stream=new GZIPInputStream(Files.newInputStream(Path.of("server/src/main/resources/arcade/"+id+".gz")))){
            var a=new ArcadeMatch("000000123456",json.readTree(stream),mode,level,"public");
            a.rng.setSeed(425);
            for(int i=1;i<=players;i++)a.join(i,names[(i-1)%names.length]).ready=true;
            return a;
        }
    }
    static void check(boolean v,String msg){if(!v)throw new AssertionError(msg);}
    static void step(ArcadeMatch a,int ticks){for(int t=0;t<ticks;t++)a.tick();}
    static void save(ArcadeMatch a,String type,double zoom){
        records.add(json.valueToTree(Map.of("state",a.view(a.people.get(1L)),"name",a.game+"-"+type,"zoom",zoom)));
    }
    static void command(ArcadeMatch a,long uid,String op){
        a.input(a.people.get(uid),json.valueToTree(Map.of("op",op)));
    }
    static void shots(String game)throws Exception{
        int n=switch(game){case "orbit"->6;case "move"->4;case "hop"->1;default->2;};
        var a=create(game,0,0,n);
        save(a,"start",1);
        a.start();step(a,2);
        var me=a.people.get(1L);
        if(game.equals("rush")){me.z=-5;me.x=0;}
        if(game.equals("move")){me.x=-1.85;me.z=5;command(a,1,"use");}
        if(game.equals("orbit")){me.x=0;me.z=2.8;}
        step(a,6);
        save(a,"play",1);
        save(a,"detail",.64);
        save(a,"wide",1.49);
        if(game.equals("hop")){
            command(a,1,"press");step(a,1);command(a,1,"release");step(a,17);
        }else step(a,a.limit*3+10);
        check(a.phase.equals("result"),game+" settlement");
        save(a,"finish",1);
        a=create(game,game.equals("hop")?2:0,0,game.equals("move")?4:8);
        a.start();step(a,4);
        if(game.equals("hop")){
            for(long i=1;i<=8;i++){command(a,i,"press");step(a,1);}
            for(long i=1;i<=8;i+=2)command(a,i,"release");
        }
        for(var p:a.people.values())if(!game.equals("hop")){
            p.dx=Math.sin(p.slot);p.dz=-.7;p.lastInput=a.clock;
        }
        step(a,6);
        save(a,"group",1);
    }
    static void checkpoints()throws Exception{
        for(int level=0;level<15;level++){
            if(level==5)continue;
            var a=create("rush",0,level,2);a.start();
            var p=a.people.get(1L);
            double x=p.x,z=p.z;
            p.z=-12;p.x=0;a.rush.fall(p);
            check(p.x==x&&p.z==z&&p.check==0,"start line respawn");
            for(int i=5;i<=a.rush.tiles;i+=5){
                p.x=a.rush.center(i);p.z=-6*i;p.y=1.8;p.vy=2;p.planted=false;
                a.tick();check(p.check==i,"airborne checkpoint");
                check(a.rush.sink[i]==0&&a.rush.angle[i]==0,"stable checkpoint");
                check(a.people.get(2L).check==0,"per runner checkpoint");
                p.x=14;p.z-=9;p.y= -3.6;p.vy= -5;a.tick();
                check(p.z==-6*i&&p.x==a.rush.center(i)&&p.planted&&p.down==0&&p.body==null,"respawn on stripe");
                p.z+=6;a.tick();check(p.check==i,"checkpoint monotonic");
            }
            a.rush.begin();check(p.check==0&&p.respawns==0,"clear lap");
        }
    }
    static void rushPhysics()throws Exception{
        var match=create("rush",0,0,3);
        match.start();
        var p=match.people.get(1L);
        p.dz=-1;
        step(match,1);
        check(p.vz<0&&p.vz> -6,"start accelerates");
        command(match,1,"jump");
        step(match,6);
        var high=p.y;
        check(high>1.2&&high<2&&!p.planted,"jump apex");
        command(match,1,"jump");
        step(match,1);
        check(p.vy<4,"no double jump");
        step(match,11);
        check(p.planted&&p.y==0&&p.landAt>0,"jump lands");
        for(int sign:List.of(-1,1)){
            var race=create("rush",0,0,2);
            race.start();race.tick();
            var runner=race.people.get(1L);
            runner.x=sign*2;runner.z=-12;runner.guard=0;
            Object[] bar={"w2","bar",0.,.55,-12.,10.,.46,.52,0.,0.};
            check(race.rush.strike(runner,bar,runner.x,0,runner.z),"rotating arm contact");
            check(runner.vz*sign<0&&runner.vy>0&&(runner.z+12)*sign<0&&Math.abs(runner.z+12)<=.421,"bounded separation along tangential impulse");
            boolean bounced=false;
            for(int k=0;k<39;k++){
                race.tick();
                if(runner.rebounced)bounced=true;
                if(runner.down==0)break;
            }
            check(bounced&&runner.down==0&&runner.planted,"restitution then recovery "+List.of(bounced,runner.down,runner.planted,runner.x,runner.z,runner.contactSpeed));
        }
        var arena=create("rush",0,5,3);
        arena.start();arena.elapsed=239;arena.tick();
        check(arena.props.stream().anyMatch(o->o[0].equals("inner")),"inner sweep");
        var fast=arena.people.get(1L);
        fast.x=9.8;fast.z=0;
        arena.elapsed=1380;
        Object[] tip={"arm","bar",0.,.5,0.,22.,.48,.55,.043,0.};
        check(arena.rush.strike(fast,tip,9.8,0,-.39),"swept arm tip");
    }
    static void crowdPhysics()throws Exception{
        var race=create("rush",0,0,2);
        race.start();
        var a=race.people.get(1L);var b=race.people.get(2L);
        a.x=b.x=0;a.z=.46;b.z=-.46;a.vz=-4;b.vz=4;
        race.rush.contacts();
        check(a.z-b.z>.999&&a.vz>0&&b.vz<0&&a.body==null,"light bump separates");
        check(a.brace>0&&a.imbalance>0,"moderate hit triggers catch step");
        var bridge=create("rush",0,1,2);
        bridge.start();
        var guest=bridge.join(3,"visitor");
        guest.x=3;guest.z=-6;bridge.tick();
        check(guest.practice&&bridge.rush.angle[1]==0,"practice does not tilt bridge");
        var islands=create("rush",0,3,2);
        islands.start();
        var arrival=islands.join(3,"visitor");
        arrival.x=Math.sin(1.73)*2;arrival.z=-6;islands.tick();
        check(arrival.practice&&islands.rush.sink[1]==0,"practice does not sink an island");
        var pressure=create("rush",0,0,2);
        pressure.start();
        var pushed=pressure.people.get(1L);
        for(int i=0;i<4&&pushed.body==null;i++){
            pressure.rush.push(pushed,1,0,.03,4,8);pressure.tick();
        }
        check(pushed.body!=null,"unresolved lateral impulses break balance");
        var ring=create("rush",0,5,2);
        ring.start();
        var onBar=ring.people.get(1L);
        onBar.x=2;onBar.y=0;onBar.z=0;
        ring.rush.obstacles.add(new Object[]{"arm","bar",0.,.5,0.,12.,.48,.55,0.,0.});
        ring.rush.clearRecovery(onBar);ring.rush.clearRecovery(onBar);
        check(Math.abs(onBar.z)>.65,"support point separates from rotating arm");
        b.practice=true;a.z=b.z=0;race.rush.contacts();
        check(a.z==0&&b.z==0,"practice isolation");b.practice=false;
        a.y=2;race.rush.contacts();check(a.z==0,"vertical clearance");
        a.y=0;a.z=.42;b.z=-.42;a.vz=-8;b.vz=8;
        race.tick();a.z=.47;b.z=-.47;a.vz=-8;b.vz=8;race.rush.contacts();
        check(a.body!=null&&b.body!=null,"both tumble");
        var test=create("rush",0,0,2);
        test.start();
        var fallen=test.people.get(1L);var upright=test.people.get(2L);
        fallen.x=0;upright.x=1.23;
        test.rush.topple(fallen,4);
        var head=fallen.body.j[2];
        head.x=.92;head.y=.42;
        test.rush.contacts();
        check(upright.x-head.x>.6,"fallen head separated from standing runner");
        boolean rose=false;
        for(int i=0;i<38;i++){
            race.tick();
            if(i==6)save(race,"tumble",.81);
            if(a.body==null)break;
            check(a.body.snapshot().length==45,"wire pose");
            for(var pt:a.body.j)check(Double.isFinite(pt.y)&&pt.y>=pt.r-.005,"joint above deck");
            if(a.body.rise==4){save(race,"recover",.86);rose=true;}
        }
        check(rose&&a.body==null&&a.down==0&&a.planted,"stand up");
        for(int level=0;level<15;level++){
            var group=create("rush",0,level,16);
            group.start();
            for(int i=0;i<500;i++){
                for(var p:group.people.values()){
                    p.dx=-p.x;p.dz=-p.z-1;
                    p.lastInput=group.clock;p.run=true;
                    if(i%41==p.slot)command(group,p.id,"dive");
                }
                group.tick();
                for(var p:group.people.values())
                    check(Double.isFinite(p.x+p.y+p.z)&&absSpeed(p)<45,"unstable pile");
            }
        }
    }
    static double absSpeed(ArcadeMatch.Player p){return Math.hypot(p.vx,p.vz);}
    static void vote(ArcadeMatch m,ArcadeMatch.Player player,long id){
        m.input(player,json.valueToTree(Map.of("op","vote","id",id)));
    }
    static void orbitChecks()throws Exception{
        var test=create("orbit",0,0,5);test.start();
        var scientist=test.people.values().stream().filter(p->!p.bad).findFirst().orElseThrow();
        var other=test.people.values().stream().filter(p->!p.bad&&p!=scientist).findFirst().orElseThrow();
        scientist.x=scientist.z=other.x=other.z=0;
        command(test,scientist.id,"use");test.detach(scientist,false);
        step(test,82);test.join(scientist.id,"return");command(test,scientist.id,"use");
        check(scientist.task==0&&test.orbit.done.isEmpty(),"no offline calibration");
        command(test,other.id,"use");step(test,80);command(test,scientist.id,"use");
        check(other.task<0&&scientist.score==1,"cancel duplicate calibration");
        for(int pass=1;pass<=2;pass++){
            check(test.orbit.pass==pass&&test.orbit.passes==2,"wrong calibration pass");
            for(int i=0;i<test.orbit.stations().size();i++){
                if(test.orbit.done.contains(i))continue;
                var terminal=test.pack.get("stations").get(i);
                scientist.x=terminal.get(1).asDouble();scientist.z=terminal.get(2).asDouble();
                step(test,4);command(test,scientist.id,"use");
                if(pass==2&&i==test.orbit.stations().size()-1){test.orbit.alarm=0;test.orbit.danger=500;}
                for(int k=0;k<12&&scientist.task>=0;k++){
                    step(test,10);command(test,scientist.id,"use");
                }
            }
            if(pass==1)check(test.orbit.done.isEmpty()&&test.playing(),"reset completed station markers");
        }
        check(test.playing()&&test.orbit.done.size()==test.orbit.stations().size(),"must repair before victory");
        scientist.x=scientist.z=0;step(test,4);command(test,scientist.id,"use");
        check(test.result.equals("科研员胜利")&&scientist.score==2*test.orbit.stations().size(),"multi-pass task victory");
        var timed=create("orbit",0,0,5);timed.start();step(timed,230);
        var infiltrator=timed.people.values().stream().filter(p->p.bad).findFirst().orElseThrow();
        command(timed,infiltrator.id,"sabotage");step(timed,1001);
        check(timed.result.equals("潜伏者胜利"),"sabotage victory");

        var m=create("orbit",0,0,8);m.start();
        var scientists=m.people.values().stream().filter(p->!p.bad).toList();
        var spy=m.people.values().stream().filter(p->p.bad).findFirst().orElseThrow();
        var witness=scientists.get(0);var victim=scientists.get(1);var far=scientists.get(2);
        var late=m.join(98,"next");
        for(var p:m.people.values()){p.x=10;p.z=10;}
        // Find an actual internal partition with a clear approach on both
        // sides. The previous fixed test coordinates are now in the same room.
        double nx=0,nz=0;
        boolean found=false;
        for(var wall:m.pack.get("scenes").get(0).get("segments")){
            double x=wall.get(0).asDouble(),z=wall.get(1).asDouble();
            double dx=wall.get(2).asDouble()-x,dz=wall.get(3).asDouble()-z;
            double length=Math.hypot(dx,dz);
            if(length<2.8||wall.get(4).asDouble()>.5)continue;
            nx=dz/length;nz=-dx/length;
            x+=.5*dx;z+=.5*dz;
            if(Math.hypot(x-10,z-10)<12)continue;
            spy.x=x-.91*nx;spy.z=z-.91*nz;
            victim.x=x+.91*nx;victim.z=z+.91*nz;
            if(!m.orbit.clear(spy,spy.x,spy.z)||!m.orbit.clear(victim,victim.x,victim.z))continue;
            if(!m.orbit.clear(witness,spy.x-1.22*nx,spy.z-1.22*nz))continue;
            if(!m.orbit.clear(witness,spy.x-1.22*nz,spy.z+1.22*nx))continue;
            found=true;break;
        }
        check(found&&spy.dist(victim.x,victim.z)<1.9,"valid short-range partition test");
        double nearX=spy.x,nearZ=spy.z,oppositeX=victim.x,oppositeZ=victim.z;
        step(m,200);command(m,spy.id,"dive");
        check(!victim.out&&!m.orbit.visible(spy,victim),"no strike through walls");
        victim.x=nearX;victim.z=nearZ;
        spy.x=nearX-1.22*nx;spy.z=nearZ-1.22*nz;
        witness.x=nearX-1.22*nz;witness.z=nearZ+1.22*nx;step(m,4);
        check(((Number)m.view(spy).get("target")).longValue()==victim.id,"closest target");
        command(m,spy.id,"dive");
        check(victim.out&&!witness.out&&spy.cool>0,"elimination");
        var seen=json.valueToTree(m.view(witness));
        check(seen.path("report").asLong()==victim.id&&seen.path("bodies").size()==1,"witness can report");
        if(m.pack.path("models").has("beacon"))
            check(seen.path("props").get(0).get(1).asText().equals("beacon"),"visible beacon");
        witness.x=oppositeX;witness.z=oppositeZ;
        for(var p:List.of(witness,far,late,victim)){
            var hidden=json.valueToTree(m.view(p));
            check(hidden.path("bodies").isEmpty()&&hidden.path("props").isEmpty(),"beacon leaked");
            if(p!=victim)check(!hidden.path("players").get(victim.slot).path("out").asBoolean(),"unreported casualty leaked");
        }
        command(m,witness.id,"report");check(m.phase.equals("play"),"report through wall");
        m.orbit.alarm=4;m.orbit.danger=250;witness.meetingUses=2;
        witness.x=nearX-1.22*nz;witness.z=nearZ+1.22*nx;
        step(m,4);command(m,witness.id,"report");
        check(m.phase.equals("meeting")&&m.orbit.bodies.isEmpty()&&witness.meetingUses==2,"report bypasses emergency limits");
        check(m.orbit.reason.contains(victim.name)&&m.view(witness).get("voters").equals(7),"report roster");
        int danger=m.orbit.danger;step(m,50);check(m.orbit.danger==danger,"meeting paused sabotage");
        for(var p:List.of(late,victim)){
            m.detach(p,false);check(m.join(p.id,"return")==p,"reserved seat");
            var hidden=json.valueToTree(m.view(p));
            check(!hidden.has("chat")&&!hidden.has("reason")&&!hidden.has("votes")&&!hidden.has("allies")
                &&hidden.path("alarm").asInt(-1)==-1,"reconnected spectator intel");
            m.input(p,json.valueToTree(Map.of("op","say","text","ignored")));vote(m,p,spy.id);
            check(p.vote<0&&m.chat.size()==1,"spectator interaction");
            vote(m,witness,p.id);check(witness.vote<0,"ineligible nominee");
        }
        var line=json.valueToTree(Map.of("op","say","text","test\nmessage"));
        m.input(witness,line);m.input(witness,line);
        check(m.chat.size()==2&&m.chat.get(1).endsWith("test message"),"chat rate and line safety");
        m.detach(spy,false);vote(m,witness,spy.id);vote(m,witness,0);
        check(witness.vote==spy.id&&m.view(witness).get("votes").equals(1),"one ballot, offline nominee");
        for(var p:m.people.values())if(p.active())vote(m,p,spy.id);
        check(m.phase.equals("meeting"),"allow reserved player to reconnect and vote");
        m.join(spy.id,"return");vote(m,spy,0);
        check(spy.out&&m.phase.equals("play")&&m.orbit.danger==danger,"vote resolves after reconnect");
        var v=create("orbit",0,0,5);v.start();step(v,201);
        var crew=v.people.values().stream().filter(p->!p.bad).toList();
        command(v,crew.get(0).id,"meeting");vote(v,crew.get(0),crew.get(1).id);
        v.detach(crew.get(1),true);check(crew.get(0).vote<0,"allow revote on permanent departure");
        vote(v,crew.get(0),crew.get(2).id);step(v,42*20);
        check(v.phase.equals("play")&&!crew.get(2).out,"timeout counts missing votes as skips");
        v.detach(crew.get(2),true);v.detach(crew.get(3),true);
        check(v.result.equals("潜伏者胜利"),"parity on departure");
        var expiry=create("orbit",0,0,5);expiry.start();step(expiry,201);
        var last=expiry.people.values().stream().filter(p->!p.bad).findFirst().orElseThrow();
        command(expiry,last.id,"meeting");
        expiry.detach(last,false);
        for(var p:expiry.people.values())if(p.active())vote(expiry,p,0);
        check(expiry.phase.equals("meeting"),"reserved voter still has time");
        expiry.detach(last,true);
        check(expiry.phase.equals("play"),"resolve immediately on last voter expiry");
        orbitRosters();
    }
    public static void main(String[] args)throws Exception{
        orbitChecks();
        if(Arrays.asList(args).contains("--orbit")){System.out.println("PASS: Orbit gameplay and privacy");return;}
        crowdPhysics();
        checkpoints();rushPhysics();
        check(Files.size(Path.of("server/src/main/resources/arcade/rush.gz"))<24000,"rush.gz budget");
        for(String id:List.of("rush","hop","move","orbit"))shots(id);
        for(int i=0;i<6;i++){
            var race=create("rush",0,i,6);
            race.start();
            int index=0;
            for(var runner:race.people.values()){
                runner.x=i==1?1+index*.34:i==3?2:(index%2==0?-1:1)*(index==0?0:1.2+index*.45);
                runner.z=i==5?index-1:i==3?-6-6*index:-5-index*1.8;
                runner.dz=-1;runner.lastInput=0;
                if(index==1||index==4)command(race,runner.id,"jump");
                if(index==2)command(race,runner.id,"dive");
                index++;
            }
            step(race,5);
            save(race,"course"+i,1);
            if(i==0){
                command(race,1,"jump");step(race,5);save(race,"leap",1);
                command(race,1,"dive");step(race,2);save(race,"dive",1);
            }
        }
        var full=create("rush",0,0,16);
        full.start();
        for(var runner:full.people.values()){runner.dz=-1;runner.lastInput=full.clock;}
        step(full,10);
        save(full,"full-group",1);
        var gate=full.people.get(1L);
        gate.z=-28;gate.x=0;
        save(full,"gantry",1.52);
        Files.createDirectories(Path.of("build/arcade-review"));
        json.writeValue(Path.of("build/arcade-review/frames.json").toFile(),records);
        for(int i=0;i<6;i++){
            var r=create("rush",0,i,3);
            r.start();step(r,1);check(!r.props.isEmpty(),"empty course");
            var p=r.people.get(1L);
            p.x=20;
            step(r,19);
            check(i==5?p.finished>0:Math.abs(p.x)<5,"fall on "+i);
        }
        var survive=create("rush",1,0,8);
        survive.start();step(survive,4600);check(survive.phase.equals("result"),"elimination never ended");
        var shortRoom=create("rush",1,0,7);shortRoom.start();check(!shortRoom.playing(),"minimum 8");
        var rush=create("rush",2,1,16);rush.start();
        check(rush.people.values().stream().filter(p->p.team==0).count()==8,"team balance");
        try{rush.join(17,"overflow");throw new AssertionError("17th seat");}catch(org.springframework.web.server.ResponseStatusException e){check(e.getStatusCode().value()==409,"capacity");}
        var hop=create("hop",2,0,2);
        hop.start();
        var pad=hop.hop.pads.get(1);
        int charge=(int)Math.round((Math.hypot(pad.x(),pad.z())-hop.hop.gap)*30/7);
        command(hop,1,"press");step(hop,charge-1);command(hop,1,"release");step(hop,13);
        check(hop.people.get(1L).score==2,"perfect jump");
        var relay=create("hop",3,0,3);relay.start();command(relay,2,"press");
        check(!relay.people.get(2L).pressed,"relay turn");
        var move=create("move",0,0,2);move.start();
        var x=move.people.get(1L);var y=move.people.get(2L);
        x.x=-1.7;y.x=1.7;x.z=y.z=5;
        command(move,1,"use");var item=move.move.held(x);
        check(item!=null&&item.id==0,"pick furniture");
        x.dz=-1;step(move,3);check(item.z==5,"one player lifted oversized load");
        command(move,2,"use");y.dz=-1;step(move,2);check(item.z<5,"players did not carry");
        move.detach(x,false);check(item.hands.isEmpty(),"holder lost");
        check(move.join(1,"same")==x,"reconnect");
        for(int scene=0;scene<4;scene++){
            var room=create("move",0,scene,2);room.start();
            var left=room.people.get(1L);var right=room.people.get(2L);
            left.x=-.6;right.x=.6;left.z=right.z=5;
            command(room,1,"use");command(room,2,"use");step(room,4);
            command(room,1,"dive");step(room,12);
            var load=room.move.held(left);
            check(Math.abs(load.yaw-Math.PI/2)<.001,"rotation");
            for(int i=0;i<200&&!load.done;i++){
                for(var person:room.people.values()){
                    person.dz=-1;person.lastInput=room.clock;
                }
                room.tick();
            }
            check(load.done,"moving door impassable "+scene);
        }
        var endurance=create("rush",0,0,16);
        Set<String> ids=new HashSet<>();
        for(int i=0;i<36000;i++){
            if(!endurance.playing()){
                for(var seat:endurance.people.values())seat.ready=true;
                endurance.start();
                check(ids.add(endurance.matchId),"duplicate match id");
            }
            endurance.tick();
            if(endurance.phase.equals("result")){
                var result=endurance.result;
                endurance.finish("duplicate");
                check(endurance.result.equals(result),"second settlement");
            }
        }
        check(ids.size()==8,"expected eight full three-round timeouts in 36,000 ticks");
        System.out.println("PASS: authoritative gameplay, privacy, room limits, reconnect, " + records.size() + " visual fixtures");
    }
    static void orbitRosters()throws Exception{
        var small=create("orbit",0,0,4);small.start();check(!small.playing(),"minimum five players");
        for(int n=5;n<=16;n++){
            var m=create("orbit",0,0,n);m.start();
            long count=m.people.values().stream().filter(p->p.bad).count();
            check(count==(n<8?1:n<12?2:3),"wrong spies");
            check(m.orbit.passes==2,"scaled calibration passes");
            if(n<16){
                var late=m.join(99,"waiting");
                var filtered=json.valueToTree(m.view(late));
                check(!filtered.has("role")&&!filtered.has("tasks"),"waiter saw role");
                for(var row:filtered.path("players"))check(!row.has("x")&&!row.has("bad"),"waiter saw positions");
            }
            var crew=m.people.values().stream().filter(p->!p.bad&&!p.waiting).findFirst().orElseThrow();
            var spy=m.people.values().stream().filter(p->p.bad).findFirst().orElseThrow();
            var participant=json.valueToTree(m.view(crew));
            check(!participant.has("allies")&&!participant.has("cool")&&!participant.has("sabotage"),"spy intel leaked");
            check(json.valueToTree(m.view(spy)).path("allies").size()==count,"missing spy allies");
            step(m,205);
            command(m,spy.id,"sabotage");check(m.orbit.alarm>=0,"sabotage");
            int alarm=m.orbit.alarm;
            crew.x=m.pack.get("stations").get(alarm).get(1).asDouble();
            crew.z=m.pack.get("stations").get(alarm).get(2).asDouble();
            command(m,crew.id,"use");check(m.orbit.alarm<0,"repair");
            step(m,4);command(m,crew.id,"meeting");check(m.phase.equals("meeting"),"meeting");
            for(var p:m.people.values())if(!p.waiting)m.input(p,json.valueToTree(Map.of("op","vote","id",spy.id)));
            check(spy.out,"vote failed");
            if(n<8)check(m.phase.equals("result"),"last infiltrator");
        }
    }
}
