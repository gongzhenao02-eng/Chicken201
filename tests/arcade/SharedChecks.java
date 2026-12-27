package campus;

import static campus.MatchChecks.*;
import java.util.*;

public class SharedChecks {
    static int snapshots;
    static void distinct(ArcadeMatch m){
        var slots=new HashSet<String>();
        for(var p:m.people.values())if(!p.waiting&&p.air==0){
            var pad=m.hop.pads.get(p.step);
            check(p.dist(pad.x(),pad.z())+.34<1.22*m.hop.width,"foot outside platform");
            check(slots.add(p.step+"/"+p.berth)&&p.y==0,"duplicate slot or floating");
            for(var other:m.people.values())if(other!=p&&other.air==0&&!other.waiting)
                check(other.dist(p.x,p.z)>1.11,"helmet overlap");
        }
        snapshots++;
    }
    static void leap(ArcadeMatch m,long id){
        int charge=(int)m.view(m.people.get(id)).get("center");
        command(m,id,"press");step(m,charge-1);command(m,id,"release");
    }
    static void stand(int n)throws Exception{
        var m=create("hop",2,0,n);m.start();distinct(m);
        for(long j=1;j<=n;j++){
            leap(m,j);
            var p=m.people.get(j);
            if(j==2){
                check(p.slideOn==1,"no head contact reserved");
                step(m,9);
                var first=m.people.get(1L);
                check(first.dist(p.x,p.z)<.001&&Math.abs(p.y-1.87)<.001,"incorrect helmet position");
                var otherView=json.valueToTree(m.view(first)).path("players").get(1);
                check(otherView.has("slide")&&otherView.path("slide").asDouble()==0,"missing contact");
                double distance=0;
                for(int i=0;i<8;i++){
                    step(m,1);
                    double d=first.dist(p.x,p.z);
                    check(d>distance&&d-distance<.251,"slide discontinuity");
                    distance=d;
                }
            }else step(m,17);
            check(p.step==1&&p.score==2,"incorrect score");distinct(m);
        }
        check(!m.view(m.people.get(1L)).containsKey("scale"),"scaled avatar");
        for(int k=0;k<13;k++){
            int center=(int)m.view(m.people.get(1L)).get("center");
            for(long j=1;j<=n;j++)command(m,j,"press");
            step(m,center-1);
            for(long j=n;j>0;j--)command(m,j,"release");
            boolean hit=false;
            for(int t=0;t<13;t++){
                step(m,1);
                for(var p:m.people.values()){
                    if(p.contact>0)hit=true;
                    for(var b:m.people.values())if(p!=b)check(p.dist(b.x,b.z)>1.14,"air overlap "+n+" "+t);
                }
            }
            check(hit,"no impact");
            step(m,4);distinct(m);
            for(var p:m.people.values())check(p.step==k+2&&p.streak==Math.min(5,p.step),"shared charge fairness");
        }
        command(m,1,"press");command(m,1,"release");step(m,14);distinct(m);
        var pilot=m.people.get(1L);
        check(pilot.down>0&&pilot.step==14,"failed jump recovery");
        var relay=create("hop",3,0,n);relay.start();leap(relay,1);step(relay,13);distinct(relay);
        check(relay.hop.turn()==2,"relay turn");
    }
    static void jitter()throws Exception{
        var rng=new Random(799);
        for(int k=0;k<24;k++){
            var m=create("hop",2,0,16);m.start();
            int charge=(int)m.view(m.people.get(1L)).get("center");
            int[] delay=rng.ints(16,0,3+k).toArray();
            for(int i=0;i<charge+46;i++){
                for(int j=0;j<16;j++){
                    if(i==delay[j])command(m,j+1,"press");
                    if(i==delay[j]+charge-1)command(m,j+1,"release");
                }
                step(m,1);
                distinct(m);
                for(var a:m.people.values())for(var b:m.people.values())if(a.id<b.id){
                    double dy=Math.abs(a.y-b.y);
                    if(dy<1.35)check(a.dist(b.x,b.z)>.79,"intersecting bodies "+i+" "+a.id+" "+b.id+" dy="+dy+" d="+a.dist(b.x,b.z)+" air="+a.air+","+b.air+" slides="+a.slideOn+","+b.slideOn+" k="+k);
                    if(dy<1.65)check(a.dist(b.x,b.z)>.5,"intersecting feet "+i+" "+a.id+" "+b.id);
                }
            }
            for(var p:m.people.values())check(p.step==1&&p.score==2,"staggered landing");
        }
        var race=create("hop",1,0,2);race.start();
        for(int i=0;i<15;i++){
            int charge=(int)race.view(race.people.get(1L)).get("center");
            command(race,1,"press");command(race,2,"press");step(race,charge-1);
            command(race,2,"release");command(race,1,"release");step(race,13);
        }
        check(race.phase.equals("result")&&race.people.values().stream().allMatch(p->p.step==15&&race.result.contains(p.name)),"tied finish");
    }
    static void ship()throws Exception{
        var m=create("orbit",0,0,5);m.start();
        var pilot=m.people.get(1L);
        m.people.values().removeIf(p->p!=pilot);
        var cells=m.pack.path("scenes").path(0).path("cells");
        var seen=new HashSet<Integer>();var visit=new ArrayDeque<Integer>();
        for(int i=0;i<cells.size();i++){
            var room=cells.get(i);
            if(room.get(0).asInt()==0&&room.get(1).asInt()==0)visit.add(i);
        }
        while(!visit.isEmpty()){
            int index=visit.remove();
            if(!seen.add(index))continue;
            var base=cells.get(index);
            int x=base.get(0).asInt(),z=base.get(1).asInt();
            for(int j=0;j<cells.size();j++){
                var dest=cells.get(j);
                int dx=dest.get(0).asInt()-x,dz=dest.get(1).asInt()-z;
                if(Math.hypot(dx,dz)!=10)continue;
                for(int k=0;k<=50;k++)check(m.orbit.clear(pilot,x+dx*k/50.,z+dz*k/50.),"blocked "+index+" -> "+j);
                visit.add(j);
            }
        }
        check(seen.size()==31&&m.orbit.stations().size()==16,"disconnected deck");
        check(!m.orbit.clear(pilot,0,40)&&!m.orbit.clear(pilot,30,-30),"outside hull");
        for(var station:m.orbit.stations())check(m.orbit.clear(pilot,station.get(1).asDouble(),station.get(2).asDouble()),"station");
    }
    static void walk()throws Exception{
        var m=create("orbit",0,0,16);m.start();
        var rng=new Random(827);
        for(int i=0;i<1200;i++){
            for(var p:m.people.values()){
                if(i%17==0){
                    p.dx=i<100?-p.x:rng.nextDouble()*2-1;
                    p.dz=i<100?-p.z:rng.nextDouble()*2-1;
                }
                p.lastInput=m.clock;
            }
            m.tick();
            for(var p:m.people.values()){
                check(m.orbit.clear(p,p.x,p.z),"scenery penetration "+i+" "+p.id);
                for(var b:m.people.values())if(b!=p)check(b.dist(p.x,p.z)>=1.09999,"pair penetration "+i+" "+p.id);
            }
        }
    }
    public static void main(String[] args)throws Exception{
        for(int n=2;n<=16;n++)stand(n);
        var m=create("hop",1,0,2);m.start();leap(m,1);step(m,13);leap(m,2);step(m,6);
        m.detach(m.people.get(1L),true);step(m,17);distinct(m);
        check(m.people.get(2L).step==1,"departure during jump");
        jitter();ship();walk();
        System.out.println("PASS 2-16 players, "+snapshots+" layouts, head slides, falls, relay, departure and 19200 Orbit position checks");
    }
}
