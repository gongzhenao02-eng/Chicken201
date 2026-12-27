package campus;
import static campus.MatchChecks.*;
import java.nio.file.*;
import java.util.*;

public class ArcadePolish {
    public static void main(String[] args) throws Exception{
        var h=create("hop",0,0,1);
        h.start();
        var p=h.people.get(1L);
        for(int i=0;i<64;i++){
            command(h,1,"press");step(h,7);command(h,1,"cancel");
            check(p.charge==0&&!p.pressed&&p.air==0,"cancel must never launch");
            int[] band=(int[])h.view(p).get("band");
            var a=h.hop.pads.get(i+1);
            double d=p.dist(a.x(),a.z());
            for(int charge=1;charge<=30;charge++)
                check((charge>=band[0]&&charge<=band[1])==(Math.abs(7.*charge/30-d)<=1.22),"range mismatch");
            command(h,1,"press");step(h,(band[0]+band[1])/2-1);command(h,1,"release");
            var start=(double[])h.view(p).get("origin");
            step(h,8);
            check(Arrays.equals(start,(double[])h.view(p).get("origin")),"unstable camera origin");
            step(h,5);check(p.step==i+1,"landing failed");
        }
        var buffer=create("hop",0,0,1);buffer.start();
        var pilot=buffer.people.get(1L);
        command(buffer,1,"press");step(buffer,(int)buffer.view(pilot).get("center")-1);
        command(buffer,1,"release");step(buffer,10);
        command(buffer,1,"press");check(pilot.jumpBuffer==1,"early press ignored");
        command(buffer,1,"release");check(pilot.jumpBuffer==0,"release must clear queued press");
        command(buffer,1,"press");step(buffer,3);
        check(pilot.step==1&&pilot.pressed&&pilot.charge==1,"buffer not consumed on landing");
        var g=create("orbit",0,0,6);
        g.start();
        var spy=g.people.values().stream().filter(v->v.bad).findFirst().orElseThrow();
        var crew=g.people.values().stream().filter(v->!v.bad).toList();
        var observer=crew.get(0);
        var shots=new ArrayList<Object>();
        java.util.function.Consumer<String> snap=name->shots.add(json.valueToTree(Map.of("state",g.view(observer),"name","orbit-"+name,"zoom",1)));
        step(g,201);
        for(int i=0;i<g.orbit.stations().size();i++){
            var s=g.orbit.stations().get(i);
            observer.x=s.get(1).asDouble();observer.z=s.get(2).asDouble()+1.66;
            snap.accept("station"+i);
        }
        observer.x=0;observer.z=1.66;
        command(g,observer.id,"use");step(g,42);snap.accept("working");
        check(!((Map<?,?>)g.view(observer).get("console")).get("ready").equals(true),"premature task");
        check(!g.view(spy).containsKey("console"),"task privacy");
        step(g,40);check(((Map<?,?>)g.view(observer).get("console")).get("ready").equals(true),"sample timer");
        command(g,observer.id,"use");step(g,4);snap.accept("completed");
        command(g,spy.id,"sabotage");step(g,4);snap.accept("fault");
        int alarm=g.orbit.alarm;
        var s=g.orbit.stations().get(alarm);
        observer.x=s.get(1).asDouble();observer.z=s.get(2).asDouble()+1.65;
        snap.accept("repair");command(g,observer.id,"use");step(g,5);
        spy.x=2.5;spy.z=-.5;crew.get(1).x=2.5;crew.get(1).z=-.47;
        observer.x=2.5;observer.z=1.43;
        command(g,spy.id,"dive");step(g,4);
        check(((Number)g.view(observer).get("report")).longValue()>0,"missing beacon");
        snap.accept("beacon");command(g,observer.id,"report");step(g,3);
        check(g.phase.equals("meeting"),"missing meeting");
        g.input(observer,json.valueToTree(Map.of("op","say","text","我在中央实验室发现了信标。")));
        g.input(spy,json.valueToTree(Map.of("op","vote","id",0)));
        snap.accept("meeting");
        json.writeValue(Path.of(args.length>1?args[1]:"build/orbit/after/frames.json").toFile(),shots);
        System.out.println("PASS: 64 jumps, all 30 charge values and "+shots.size()+" Orbit scenes");
    }
}
