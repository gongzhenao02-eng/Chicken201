package campus;

import static campus.MatchChecks.*;
import java.nio.file.*;
import java.util.*;

/** Fixed input on both builds. No positions or outcomes are injected into the renderer. */
public class SharedFilm {
    static final List<String> controls=new ArrayList<>();
    static final List<Object> frames=new ArrayList<>();
    static void export(Path dir)throws Exception{
        Files.createDirectories(dir);
        json.writeValue(dir.resolve("trace.json").toFile(),frames);
        json.writeValue(dir.resolve("frames.json").toFile(),records);
        Files.write(dir.resolve("controls.txt"),controls);
        frames.clear();controls.clear();records.clear();
    }
    static void hop(int n,int ticks)throws Exception{
        var a=create("hop",n==1?0:2,0,n);
        a.rng.setSeed(703);a.start();
        var me=a.people.get(1L);
        for(int i=0;i<ticks;i++){
            for(int p=1;p<=n;p++){
                int start=n==1?5:n==4?5+(p-1)*22:5;
                int charge=22;
                if(n==1&&i>=46){start=46;charge=24;}
                if(n==1&&i>=89){start=89;charge=14;}
                if(n==1&&i>=123){start=123;charge=21;}
                if(n==4&&i>=127){start=127;charge=24;}
                if(i==start||i==start+charge-1){
                    String op=i==start?"press":"release";
                    controls.add(n+" "+i+" "+p+" "+op);
                    command(a,p,op);
                }
            }
            a.tick();frames.add(json.valueToTree(a.view(me)));
            if(n==1&&i==15)save(a,"charge",1);
            if(n==1&&i==32)save(a,"flight",1);
            if(n==1&&i==41)save(a,"landing1",1);
            if(n==4&&i==16)save(a,"social",1);
            if(n==4&&i==56)save(a,"contact",1);
            if(n==4&&i==60)save(a,"slide",1);
            if(n==4&&i==117)save(a,"group",1);
            if(n==4&&i==155)save(a,"group-flight",1);
            if(n==16&&i==55)save(a,"full",1);
        }
        System.out.println("Hop "+n+" seats, steps "+a.people.values().stream().map(p->p.step).toList());
    }
    static void orbit()throws Exception{
        var a=create("orbit",0,0,6);a.start();
        for(var p:a.people.values())p.bad=p.id==6;
        var me=a.people.get(1L);
        for(int i=0;i<374;i++){
            int x=i>=115&&i<160||i>=260&&i<291?1:i>=323&&i<349?-1:0;
            int z=i>=12&&i<68||i>=291&&i<323?-1:i>=175&&i<220?1:0;
            a.input(me,json.valueToTree(Map.of("op","input","x",x,"z",z)));
            boolean use=i==68||i==82||i==96||i==110||i==221||i==249;
            if(use)command(a,1,"use");
            controls.add(i+" "+x+" "+z+" "+use);
            a.tick();frames.add(json.valueToTree(a.view(me)));
            if(i==8)save(a,"station0",1);
            if(i==45)save(a,"door",1);
            if(i==91)save(a,"service",1);
            if(i==157)save(a,"garden",1);
            if(i==246)save(a,"power",1);
            if(i==316)save(a,"corner",1);
        }
        System.out.println("Orbit finished "+a.orbit.done+" panels");
    }
    public static void main(String[] args)throws Exception{
        Path dir=Path.of(args.length>1?args[1]:"build/interiors");
        hop(1,169);hop(4,187);hop(16,74);export(dir.resolve("hop").resolve(args[0]));
        orbit();export(dir.resolve("orbit").resolve(args[0]));
    }
}
