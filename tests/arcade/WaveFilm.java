package campus;

import java.nio.file.Path;
import java.util.Random;
import static campus.MatchChecks.*;

/** Reproduce contention with ordinary player inputs in either release. */
public class WaveFilm {
    static void wave(int scenario) throws Exception {
        int players=scenario==0?16:4;
        var game=create("hop",2,0,players);
        game.rng.setSeed(703);
        game.start();
        int simultaneous=0;
        for(int tick=0;tick<90;tick++){
            for(int p=1;p<=players;p++){
                if(scenario>0&&p>2)continue;
                int start=(p<=(scenario==0?6:1))?3:42;
                if(scenario>0&&p==1&&tick>=44)start=44;
                int end=start==44?(scenario==1?92:73):start+21;
                if(tick!=start&&tick!=end)continue;
                String op=tick==start?"press":"release";
                SharedFilm.controls.add(scenario+" "+p+" "+tick+" "+op);
                command(game,p,op);
            }
            game.tick();
            int paired=0;
            for(var p:game.people.values())if(p.slideOn>0&&p.air==8)paired++;
            simultaneous=Math.max(simultaneous,paired);
            SharedFilm.frames.add(json.valueToTree(game.view(game.people.get(1L))));
        }
        System.out.println("Scenario "+scenario+" concurrent head landings "+simultaneous);
    }
    // Exercise take-off clearance around stationary heads and launch waves
    // in reverse roster order. Keep the primary comparison film unchanged.
    static void mixed() throws Exception {
        var rng=new Random(9887);
        for(int k=0;k<15;k++){
            int players=switch(k%3){case 0->16;case 1->7;default->4;};
            var game=create("hop",2,0,players);
            game.rng.setSeed(k*73+7);
            game.start();
            int charge=(int)game.view(game.people.get(1L)).get("center");
            int[] delay=rng.ints(players,0,11).toArray();
            for(int i=0;i<players;i++){
                if(k<6)delay[i]=i<players/2?35:0;
                else if(k<12&&i%2==0)delay[i]+=19;
            }
            for(int tick=0;tick<charge+58;tick++){
                for(int i=0;i<players;i++){
                    if(tick!=delay[i]&&tick!=delay[i]+charge-1)continue;
                    String op=tick==delay[i]?"press":"release";
                    SharedFilm.controls.add(k+" "+(i+1)+" "+tick+" "+op);
                    command(game,i+1,op);
                }
                game.tick();
                SharedFilm.frames.add(json.valueToTree(game.view(game.people.get(1L))));
            }
        }
    }
    public static void main(String[] args)throws Exception{
        if(args.length>1&&args[1].equals("--mixed"))mixed();
        else for(int i=0;i<3;i++)wave(i);
        SharedFilm.export(Path.of(args[0]));
    }
}
