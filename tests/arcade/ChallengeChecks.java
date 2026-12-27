package campus;

import static campus.MatchChecks.*;
import static java.lang.Math.*;
import java.nio.file.*;
import java.util.*;

/** Drive live controls from spawn to finish. Direct state setup is confined to unit probes. */
public class ChallengeChecks {
    static void probes()throws Exception{
        var ferry=create("rush",0,9,2);ferry.start();
        var p=ferry.people.get(1L);
        p.x=ferry.rush.center(1);p.y=ferry.rush.elevation(1);p.z=-6;step(ferry,12);
        check(abs(p.x-ferry.rush.center(1))<.01,"ride ferry without walking");
        // A second runner changes the shared geometry. A practice player cannot.
        var passenger=ferry.people.get(2L);
        passenger.z=p.z;passenger.x=p.x+1.15;passenger.planted=true;
        passenger.practice=true;
        double unloaded=ferry.rush.elevation(1);
        ferry.rush.loadDecks();
        check(ferry.rush.elevation(1)==unloaded,"practice changed buoyancy");
        passenger.practice=false;ferry.rush.loadDecks();
        check(ferry.rush.elevation(1)<unloaded,"crowd did not displace ferry");
        var rings=create("rush",0,10,2);rings.start();
        check(rings.rush.floorAt(0,-9)<-3,"water gap blocks sprint-only shortcut");
        p=rings.people.get(1L);p.x=rings.rush.hoop(2);p.y=2.16;p.z=-12.1;
        rings.rush.scoreLoops(p,p.x,p.y,-11.9);rings.rush.scoreLoops(p,p.x,p.y,-11.9);
        check(p.score==2,"bonus once per hoop");
        p.practice=true;p.z=-24.1;p.x=rings.rush.hoop(4);rings.rush.scoreLoops(p,p.x,p.y,-23.9);
        check(p.score==2,"no bonus in practice");
        var walls=create("rush",0,11,2);walls.start();
        p=walls.people.get(1L);p.x=3.8;p.z=-11.8;walls.rush.doorway(p);
        check(p.z>=-11.321,"closed panel blocks movement");
        p.x=walls.rush.portal(2);p.z=-11.8;walls.rush.doorway(p);
        check(p.z==-11.8,"open lane");
        double opening=walls.rush.opening(2);
        for(var runner:walls.people.values()){runner.z=-6;runner.planted=true;}
        walls.rush.loadDecks();
        check(walls.rush.opening(2)<opening,"queue should constrict gate");
        var gust=create("rush",0,12,2);gust.start();
        p=gust.people.get(1L);p.x=0;p.z=-6;step(gust,9);
        check(p.x>1,"crosswind displacement");
        var grid=create("rush",0,13,2);grid.start();
        for(var runner:grid.people.values()){runner.z=-6;runner.planted=true;}
        grid.elapsed=3;grid.rush.loadDecks();
        check(grid.rush.tide[1]==1&&grid.rush.tide[2]==0,"pressure must stay local");
        for(int i=1;i<=grid.rush.tiles;i++)if(grid.rush.section(i)==13)for(int t=0;t<140;t++){
            grid.elapsed=t;int solid=0,green=0;
            for(int k=-1;k<2;k++){
                int state=grid.rush.tileState(i,k);
                if(grid.rush.floorAt(3.2*k,-6*i)>-1)solid++;
                if(state==2)green++;
                if(state==0&&t>0){grid.elapsed--;check(grid.rush.tileState(i,k)!=2,"missing tile warning");grid.elapsed++;}
            }
            check(solid==2&&green>=1,"no safe lane");
        }
    }
    static void sprintChecks()throws Exception{
        for(int level=9;level<15;level++){
            var race=create("rush",0,level,2);race.start();
            var p=race.people.get(1L);
            var forward=json.valueToTree(Map.of("op","input","x",0,"z",-1,"run",true));
            for(int i=0;i<2050&&p.finished==0&&race.round==0;i++){
                race.input(p,forward);
                race.tick();
            }
            check(p.finished==0&&race.round==0,"straight sprint cleared level "+level);
            System.out.printf("sprint only %d: checkpoint %d, falls %d%n",level,p.check/5,p.respawns);
        }
    }
    static boolean gold(ArcadeMatch.Player p,ArcadeMatch m,int i){
        String route=System.getProperty("route","mix");
        if(p.slot==0&&!route.equals("mix"))return route.equals("gold");
        return (p.slot+(i>=(m.level==12?30:20)?1:0))%2==0;
    }
    static void drive(ArcadeMatch m,ArcadeMatch.Player p){
        double d=-p.z,target=0;
        int expected=(int)round((d+3)/6);
        int i=max(1,min(m.rush.tiles,expected)),section=m.rush.section(i);
        boolean jump=false;
        if(section==9){
            target=m.rush.ferry(i,m.elapsed+9);
            jump=p.planted&&d%6<2.51&&(i%5!=1||d%6>.46);
        }
        if(section==10||section==11){
            int gate=i%5%2==1?i+1:i;
            target=section==10?m.rush.hoop(gate):m.rush.portal(gate);
        }
        if(section==12)target=m.rush.center(i)-m.rush.wind(i)*.88;
        if(section==16||section==17){
            target=m.rush.center(i);
            if(section==16)jump=p.planted&&d%6<2.54&&(i%5!=1||d%6>.48);
        }
        if(section==13){
            double best=100;
            for(int k=-1;k<=1;k++){
                int state=m.rush.tileState(i,k);
                // Prefer a tile that stays up through the landing. Amber is safe to
                // cross if the runner is already leaving it.
                double score=abs(p.x-3.2*k)+(state!=2?20:0);
                if(state==1&&6*i-d<2.4&&abs(p.x-3.2*k)<1.56)score-=20;
                if(score<best){target=k*3.2;best=score;}
            }
            if(d>0&&abs(target-p.x)>1.2&&p.planted)jump=true;
        }
        if(section==15){
            boolean fast=gold(p,m,i);
            target=fast?m.rush.highX(i):m.rush.lowX(i);
            if(fast&&p.planted&&d%6<2.31&&(i%5!=1||d%6>.8))jump=true;
        }
        if(section==0&&d%30>24)target=p.x;
        if(section==0&&m.rush.section(i+1)==10&&d%30>27)target=m.rush.hoop(i+2);
        if(section==0&&m.rush.section(i+1)==16&&d%30>27)target=m.rush.center(i+1);
        if(section==0&&m.rush.fork(i+1)&&m.rush.section(i-1)!=12){
            target=gold(p,m,i+1)?m.rush.highX(i+1):m.rush.lowX(i+1);
        }
        if(section!=15||!gold(p,m,i))for(var h:m.rush.obstacles){
            double gap=p.z-(double)h[4];
            if(gap>2&&gap<3.75&&abs(p.x-(double)h[2])<3.1)jump=true;
        }
        if(p.slot>0)target+=.53*sin(p.slot+m.elapsed*.064);
        if(p.down>0&&p.planted)jump=true;
        double dx=max(-1,min(1,(target-p.x)*.53));
        if(Boolean.getBoolean("keys"))dx=abs(target-p.x)<.37?0:signum(target-p.x);
        m.input(p,json.valueToTree(Map.of("op","input","x",dx,"z",-1,"run",true)));
        if(jump&&p.planted)command(m,p.id,"jump");
    }
    public static void main(String[] args)throws Exception{
        probes();
        if(Boolean.getBoolean("sprint")){sprintChecks();return;}
        var dir=Path.of(args[0]);Files.createDirectories(dir);
        if(Boolean.getBoolean("crowds")){
            for(int level=9;level<=14;level++){
                var m=create("rush",0,level,16);m.start();
                var frames=new ArrayList<Object>();
                for(int t=0;t<240;t++){
                    for(var q:m.people.values())if(q.active())drive(m,q);
                    m.tick();
                    frames.add(json.valueToTree(m.view(m.people.get(1L))));
                }
                json.writeValue(dir.resolve("group"+level+".json").toFile(),frames);
            }
            return;
        }
        int failures=0;
        for(int level=9;level<=14;level++){
            var m=create("rush",0,level,5);m.start();
            var p=m.people.get(1L);var frames=new ArrayList<Object>();
            int lastGate=0;
            for(int tick=0;tick<2050&&p.finished==0;tick++){
                for(var q:m.people.values())if(q.active()&&q.slot<4)drive(m,q);
                m.tick();
                if(p.check!=lastGate){
                    check(p.check==lastGate+5,"missed flag in "+level);
                    lastGate=p.check;
                }
                frames.add(json.valueToTree(m.view(p)));
                if(m.round!=0)break;
            }
            System.out.printf("level %d ticks %d finish %d z %.2f gates %d falls %d hoops %d%n",level,frames.size(),p.finished,p.z,p.check/5,p.respawns,Long.bitCount(p.loops));
            if(p.finished==0||p.check!=35||m.round!=0||level==10&&p.loops==0)failures++;
            json.writeValue(dir.resolve("route"+level+".json").toFile(),frames);
        }
        check(failures==0,"unfinished courses "+failures);
    }
}
