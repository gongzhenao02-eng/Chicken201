package campus;

import static campus.MatchChecks.*;
import java.nio.file.*;
import java.util.*;

/** Start the test pilot at each entrance, then use only normal movement input.
 * Walk each branch both ways. Record the outward trip for the client replay. */
public class PassageFilm {
    public static void main(String[] args)throws Exception{
        var folder=Path.of(args[0]);
        var scene=create("orbit",0,0,6).pack.get("scenes").get(0);
        var chapters=new ArrayList<Object>();
        int n=0;
        for(var route:scene.get("routes")){
            var points=new ArrayList<double[]>();
            for(var v:route.get("points"))points.add(new double[]{v.get(0).asDouble(),v.get(1).asDouble()});
            for(int way=0;way<2;way++){
                if(way==1)Collections.reverse(points);
                var match=create("orbit",0,0,6);
                match.start();
                for(var p:match.people.values())p.bad=p.id==6;
                var pilot=match.people.get(1L);
                pilot.x=points.get(0)[0];pilot.z=points.get(0)[1];
                pilot.facing=Math.atan2(pilot.x-points.get(1)[0],pilot.z-points.get(1)[1]);
                int start=SharedFilm.frames.size(),next=1,brake=0;
                double meters=0;
                for(int tick=0;tick<360;tick++){
                    double dx=0,dz=0;
                    while(next<points.size()){
                        double x=points.get(next)[0]-pilot.x,z=points.get(next)[1]-pilot.z;
                        double d=Math.hypot(x,z);
                        if(d<.56){next++;continue;}
                        dx=x/d;dz=z/d;break;
                    }
                    var action=Map.of("op","input","x",dx,"z",dz);
                    match.input(pilot,json.valueToTree(action));
                    double oldX=pilot.x,oldZ=pilot.z;
                    match.tick();
                    check(match.orbit.clear(pilot,pilot.x,pilot.z),"wall contact "+n+" at "+tick);
                    meters+=Math.hypot(pilot.x-oldX,pilot.z-oldZ);
                    if(way==0){
                        SharedFilm.controls.add(n+" "+tick+" "+dx+" "+dz);
                        SharedFilm.frames.add(json.valueToTree(match.view(pilot)));
                    }
                    if(next==points.size()&&++brake==8)break;
                }
                check(brake==8,"blocked run "+n+" direction "+way+" point "+next);
                if(way==0){
                    int length=SharedFilm.frames.size()-start;
                    chapters.add(Map.of("start",start,"ticks",length,"distance",meters,"route",n));
                    System.out.printf(Locale.ROOT,"%d, %d ticks, %.1f m%n",n,length,meters);
                }
            }
            n++;
        }
        SharedFilm.export(folder);
        json.writeValue(folder.resolve("chapters.json").toFile(),chapters);
    }
}
