package campus;

import java.util.*;
import java.nio.file.*;
import com.fasterxml.jackson.databind.*;
import static campus.MatchChecks.*;

/** Replay ordinary hold/release commands on a seeded course, one snapshot per server tick. */
public final class HopFilm {
    public static void main(String[] args)throws Exception {
        var dir=Path.of(args[0]);
        var frames=new ArrayList<JsonNode>();
        var inputs=new ArrayList<String>();
        for(int players:new int[]{1,4}){
            var game=create("hop",players==1?0:2,0,players);
            game.rng.setSeed(703);
            game.start();
            var me=game.people.get(1L);
            int release=0;
            for(int tick=0;tick<(players==1?350:90);tick++){
                if(tick==5||tick==release+20&&release!=0){
                    var pad=game.hop.pads.get(me.step+1);
                    release=tick+(int)Math.round(me.dist(pad.x(),pad.z())*30/7)-1;
                    for(int i=1;i<=players;i++)command(game,i,"press");
                    inputs.add(players+" start "+tick);
                }
                for(int i=1;i<=players;i++)if(release>0&&tick==release+i-1){
                    command(game,i,"release");inputs.add(i+" release "+tick);
                }
                game.tick();
                frames.add(json.valueToTree(game.view(me)));
                if(players==1&&me.step>=1&&me.step<=8&&tick==release+17)save(game,"landing"+me.step,1);
                if(tick==15)save(game,players==1?"charge":"social",1);
                if(tick==release+6&&me.step==0)save(game,players==1?"flight":"group-flight",1);
            }
            System.out.println("Seats "+players+", step "+me.step+", score "+me.score);
            check(me.step>=(players==1?8:1),"not enough landings");
        }
        json.writeValue(dir.resolve("trace.json").toFile(),frames);
        json.writeValue(dir.resolve("frames.json").toFile(),records);
        Files.write(dir.resolve("controls.txt"),inputs);
    }
}
