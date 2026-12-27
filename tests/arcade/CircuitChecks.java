package campus;
import static campus.MatchChecks.*;
import static java.lang.Math.*;
import java.nio.file.*;
import java.util.*;

/** Drive with ordinary digital input. Only isolated collision tests place runners. */
public class CircuitChecks {
    static void flags()throws Exception{
        for(int level=15;level<=20;level++){
            var m=create("rush",0,level,2);m.start();var r=m.rush;var c=r.circuit;
            var p=m.people.get(1L);
            if(level==17||level==16){
                var low=c.road[10];var high=c.road[30];
                check(hypot(low.x-high.x,low.z-high.z)<.05&&high.y-low.y>8,"crossing geometry");
                c.place(p,10,0,0);p.check=5;
                check(abs(c.floor(p,p.x,p.z)-low.y)<.001,"underpass support");
                r.checkpoint(p);check(p.check==10,"wrong layer");
                c.place(p,30,0,0);
                check(abs(c.floor(p,p.x,p.z)-high.y)<.001,"overpass support");
                r.checkpoint(p);check(p.check==10,"skipped two flags");
                c.place(p,40,0,0);r.checkpoint(p);check(p.finished==0,"shortcut finish");
            }
            p.check=0;
            for(int i=5;i<=35;i+=5){
                var d=c.road[i];c.place(p,i,0,0);p.y+=1.35;p.planted=false;p.vy=1;
                m.tick();check(p.check==i,"air gate");
                p.y=d.y-5.1;p.vy=-5;m.tick();
                check(p.node==i&&p.planted&&p.body==null&&abs(p.y-d.y)<.01&&p.dist(d.x,d.z)<.01,"wrong return");
                check(!m.people.get(2L).practice&&m.people.get(2L).check==0,"independent flags");
            }
            m.rush.begin();c=r.circuit;check(p.check==0&&p.node==0,"new lap");
            if(level==15||level==19||level==20){
                var b=m.people.get(2L);
                c.place(p,8,-1,0);c.place(b,8,1,0);p.planted=b.planted=true;
                step(m,7);
                check(c.road[8].pressure>.12,"shared plate");
                check(abs(p.y-c.road[8].y)<.05,"not riding");
            }
        }
        System.out.println("PASS 42 flags + two floor crossings + shared supports");
    }
    static void drive(ArcadeMatch m,ArcadeMatch.Player p){
        var c=m.rush.circuit;var r=c.road[p.node];var n=c.road[min(40,p.node+1)];
        double v=r.along(p.x,p.z);
        double desired=0;
        if(m.level==18)desired=-c.gust(r.i)*.78;
        if(p.slot>0)desired+=sin(p.slot*3.93+m.elapsed*.039)*1.46;
        double aimX=n.x+desired*n.c,aimZ=n.z-desired*n.s;
        double heading=c.bearing(p);
        double error=(aimX-p.x)*cos(heading)-(aimZ-p.z)*sin(heading);
        if(p.node==40)error=-r.side(p.x,p.z);
        double x=abs(error)<.51?0:signum(error);
        boolean jump=v>-.15&&v<2.74&&p.node<40;
        if(p.node==0&&v<.35)jump=false;
        m.input(p,json.valueToTree(Map.of("op","input","x",x,"z",-1,"run",true)));
        if((jump||p.down>0)&&p.planted)command(m,p.id,"jump");
    }
    public static void main(String[] args)throws Exception{
        flags();
        var dir=Path.of(args[0]);Files.createDirectories(dir);
        boolean crowd=Boolean.getBoolean("crowds");
        boolean forward=Boolean.getBoolean("forward");
        int failures=0;
        for(int level=15;level<=20;level++){
            if(Integer.getInteger("only",level)!=level)continue;
            var m=create("rush",0,level,crowd?16:5);m.start();
            var p=m.people.get(1L);var frames=new ArrayList<Object>();
            int lastGate=0;
            for(int t=0;t<(crowd?240:2080)&&p.finished==0;t++){
                for(var q:m.people.values())if(q.active()&&(crowd||q.slot<4)){
                    if(forward)m.input(q,json.valueToTree(Map.of("op","input","x",0,"z",-1,"run",true)));
                    else drive(m,q);
                }
                m.tick();
                if(lastGate!=p.check){
                    check(p.check==lastGate+5,"missed gate");lastGate=p.check;
                }
                if(!forward)frames.add(json.valueToTree(m.view(p)));
                if(m.round!=0)break;
            }
            System.out.printf("track %d %.2fs station %d gates %d falls %d%n",level,p.finished/20.,p.node,p.check/5,p.respawns);
            if(forward){check(p.finished==0,"forward only");continue;}
            if(!crowd&&(p.finished==0||p.check!=35||m.round!=0))failures++;
            json.writeValue(dir.resolve((crowd?"group":"route")+level+".json").toFile(),frames);
        }
        check(failures==0,"unfinished "+failures);
    }
}
