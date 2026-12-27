package campus;

import static campus.MatchChecks.*;
import static java.lang.Math.*;
import java.util.*;

/** Deterministic 20 Hz contact tests. Run alongside SharedChecks. */
public class LandingChecks {
    static long pairs;
    static int paired;
    static void inspect(ArcadeMatch game){
        var claimed=new HashSet<Long>();
        for(var p:game.people.values()){
            check(Double.isFinite(p.x+p.y+p.z+p.rock+p.sway),"non-finite body state");
            if(!p.waiting&&p.slideOn>0){
                check(claimed.add(p.slideOn),"double support claim");
                if(p.air==8){
                    var base=game.people.get(p.slideOn);
                    check(base!=null&&base.dist(p.x,p.z)<.001,"missed crown");
                    check(p.contact>.7&&base.contact>.7,"missing paired reaction");
                }
            }
            for(var q:game.people.values())if(p.id<q.id){
                double h=abs(p.y-q.y),d=p.dist(q.x,q.z);
                // Use the actual height of a crouched support at contact.
                if(p.slideOn==q.id&&p.air<=8)h+=1.87-p.headY;
                if(q.slideOn==p.id&&q.air<=8)h+=1.87-q.headY;
                if(h<1.65)check(d>(h<1.35?.79:.5),"penetration at "+game.clock+" p"+p.id+"/"+q.id+" air "+p.air+"/"+q.air+" d="+d+" h="+h);
                pairs++;
            }
        }
    }
    static ArcadeMatch wave(boolean reverse)throws Exception{
        var game=create("hop",2,0,16);
        game.start();
        int charge=(int)game.view(game.people.get(1L)).get("center");
        for(int start:new int[]{1,7}){
            int end=start==1?6:16;
            for(int i=start;i<=end;i++)command(game,i,"press");
            step(game,charge-1);
            for(int i=start;i<=end;i++)command(game,reverse?end-i+start:i,"release");
            for(int t=0;t<17;t++){
                step(game,1);
                inspect(game);
                if(t==8&&start==7){
                    int simultaneous=0;
                    for(var p:game.people.values())if(p.slideOn>0&&p.air==8)simultaneous++;
                    check(simultaneous>=2,"no independent paired contacts");
                    paired+=simultaneous;
                }
            }
        }
        SharedChecks.distinct(game);
        step(game,20);
        for(var p:game.people.values()){
            check(p.step==1&&p.score==2,"wave lost a jumper");
            check(hypot(p.hopX,p.hopZ)<.001&&abs(p.rock)+abs(p.sway)<.01,"residual recoil");
        }
        return game;
    }
    static void jitter()throws Exception{
        var random=new Random(799);
        for(int k=0;k<384;k++){
            int n=k<256?16:2+random.nextInt(15);
            var game=create("hop",2,0,n);
            if(k>=256)game.rng.setSeed(random.nextLong());
            game.start();
            int charge=(int)game.view(game.people.get(1L)).get("center");
            int[] delay=random.ints(n,0,3+k%24).toArray();
            for(int t=0;t<charge+46;t++){
                for(int j=0;j<n;j++){
                    if(t==delay[j])command(game,j+1,"press");
                    if(t==delay[j]+charge-1)command(game,j+1,"release");
                }
                step(game,1);
                try{inspect(game);}catch(AssertionError e){throw new AssertionError("seed case "+k+" n="+n,e);}
            }
            SharedChecks.distinct(game);
            for(var p:game.people.values())check(p.score==2&&p.step==1,"staggered score");
        }
    }
    static void sweep()throws Exception{
        var game=create("hop",2,0,2);
        game.start();
        var a=game.people.get(1L);
        var b=game.people.get(2L);
        a.air=b.air=5;a.y=b.y=2;
        a.x=-1;b.x=1;a.z=b.z=0;
        game.hop.prepare();
        a.x=1;b.x=-1;
        game.hop.contacts();
        check(b.x-a.x>1.14,"tunneled through another jumper");
        check(a.contact>0&&b.contact>0&&a.hopVX<0&&b.hopVX>0,"missing opposite impulse");
    }
    static void reconnect()throws Exception{
        var game=create("hop",2,0,4);
        game.start();
        SharedChecks.leap(game,1);step(game,13);
        SharedChecks.leap(game,2);step(game,8);
        var p=game.people.get(2L);
        game.detach(p,false);
        for(int i=0;i<14;i++){
            step(game,1);
            inspect(game);
        }
        check(!p.online()&&p.air==0&&p.step==1&&p.score==2,"disconnected jumper stalled");
        check(game.join(p.id,p.name)==p&&p.online(),"lost seat after disconnect");
        SharedChecks.distinct(game);
    }
    static void release()throws Exception{
        // Move or disconnect the supporting player on every approach and
        // slide tick. The jumper owns the berth even when the head disappears.
        for(int n:new int[]{2,4,7,16})for(int tick=0;tick<17;tick++)for(int kind=0;kind<3;kind++){
            var game=create("hop",2,0,n);
            game.start();
            SharedChecks.leap(game,1);step(game,13);
            var base=game.people.get(1L);
            var rider=game.people.get(2L);
            int time=(int)game.view(rider).get("center");
            int charge=(int)game.view(base).get("center");
            int start=time+charge;
            double prevDy=0;
            for(int i=0;i<start+24;i++){
                if(i==start-time+1)command(game,2,"press");
                if(i==start)command(game,2,"release");
                if(i==start+tick-charge+1)command(game,1,"press");
                if(i==start+tick){
                    if(kind==0)command(game,1,"release");
                    else game.detach(base,kind==1);
                }
                step(game,1);
                if(i>=start)inspect(game);
                double dy=rider.y-rider.prevY;
                if(i>=start+tick&&i<start+17){
                    check(rider.y>=0&&abs(dy)<.72,"vertical release discontinuity");
                    if(i>start+tick)check(dy<prevDy,"nonballistic fall on release");
                }
                prevDy=dy;
            }
            SharedChecks.distinct(game);
            check(rider.step==1&&rider.score==2&&rider.air==0,"lost berth after release");
        }
    }
    public static void main(String[] args)throws Exception{
        var first=wave(false);
        var second=wave(true);
        for(var p:first.people.values())check(p.berth==second.people.get(p.id).berth,"packet order changed berth");
        sweep();
        reconnect();
        release();
        jitter();
        System.out.println("PASS "+pairs+" pairs, "+paired+" paired contacts, 204 support changes, deterministic waves, recoil and swept collision");
    }
}
