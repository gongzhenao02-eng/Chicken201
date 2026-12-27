package campus;

import static java.lang.Math.*;
import static campus.ArcadeMatch.*;

/**
 * Server side position-based articulated body. World space, Y up. 4 x 80 Hz
 * substeps per snapshot. The render skeleton and game assets never enter here.
 */
final class RushBody {
    static final double DT=1./80;
    static final class Point {
        double x,y,z,vx,vy,vz,ox,oy,oz,r,w;
        Point(double a,double b,double c,double radius,double mass){
            x=a;y=b;z=c;r=radius;w=1/mass;
        }
        void move(double a,double b,double c){x+=a;y+=b;z+=c;}
        void pull(double a,double b,double c,double k){move((a-x)*k,(b-y)*k,(c-z)*k);}
    }
    // Pelvis, breastbone, helmet. Then hip/knee/ankle, shoulder/elbow/glove per side.
    final Point[] j=new Point[15];
    final Player p;
    int age,settled,rise;
    boolean quick;
    double standX,standZ,heading,fold,palmX,palmZ;
    final double energy;
    int lead;
    double support;
    RushBody(Player player){
        p=player;
        energy=min(1,hypot(p.vx,p.vz)/9);
        set(0,0,.625,0,.305,4);
        set(1,0,1.066,0,.355,4);
        set(2,0,1.555,0,.51,2);
        for(int side:new int[]{-1,1}){
            int i=side<0?3:9;
            set(i,.171*side,.577,0,.145,1.6);
            set(i+1,.19*side,.344,-.09,.125,1);
            set(i+2,.21*side,.163,.005,.158,.85);
            set(i+3,.377*side,1.066,0,.145,1.25);
            set(i+4,.49*side,.86,.04*side,.127,.7);
            set(i+5,.54*side,.66,-.09,.16,.65);
        }
        double ax=cos(p.axis+p.facing),az=-sin(p.axis+p.facing);
        for(Point a:j){
            double spin=p.spin*(.78+.07*energy);
            a.vx=p.vx-az*spin*(a.y-p.y-.96);
            a.vy=p.vy+spin*(az*(a.x-p.x)-ax*(a.z-p.z));
            a.vz=p.vz+ax*spin*(a.y-p.y-.96);
        }
    }
    void set(int i,double x,double y,double z,double r,double mass){
        double c=cos(p.facing),s=sin(p.facing);
        j[i]=new Point(p.x+x*c+z*s,p.y+y,p.z+z*c-x*s,r,mass);
    }
    void translate(double x,double z,double dvx,double dvz){
        for(Point a:j){a.move(x,0,z);a.vx+=dvx;a.vz+=dvz;}
        standX+=x;standZ+=z;palmX+=x;palmZ+=z;
    }
    // Preserve bone lengths, limit overflexion and separate limbs from the torso.
    void link(int i,int k,double lo,double hi){
        Point a=j[i],b=j[k];
        double x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=sqrt(x*x+y*y+z*z);
        if(d<1e-7||d>=lo&&d<=hi)return;
        double f=(d-(d<lo?lo:hi))/(d*(a.w+b.w));
        a.move(x*f*a.w,y*f*a.w,z*f*a.w);
        b.move(-x*f*b.w,-y*f*b.w,-z*f*b.w);
    }
    void bone(int i,int k,double length){link(i,k,length,length);}
    void constrain(){
        bone(0,1,.441);bone(1,2,.489);link(0,2,.892,.93);
        bone(3,9,.342);bone(6,12,.754);
        for(int i=3;i<=9;i+=6){
            bone(0,i,.1776);bone(1,i,.518);
            bone(1,i+3,.377);bone(0,i+3,.58);
            link(2,i+3,.535,.69);
            bone(i,i+3,.531);bone(i,15-i,.734);
            link(i,i+2,.185,.45);link(i+3,i+5,.17,.479);
            link(1,i+4,.447,.614);link(1,i+5,.49,.856);
            link(0,i+5,.44,1.06);link(2,i+5,.63,1.1);
            link(0,i+2,.34,.63);
            bone(i,i+1,.25);bone(i+1,i+2,.20);
            bone(i+3,i+4,.237);bone(i+4,i+5,.242);
        }
        link(4,10,.24,.84);link(5,11,.3,1.24);link(8,14,.29,1.72);
    }
    // Internal muscle impulses are balanced by the parent segment. They cannot
    // propel the body in free flight. Goals use the current torso, not world yaw.
    void muscle(int from,int to,double x,double y,double z,double strength){
        Point a=j[from],b=j[to];
        double k=strength*DT/(a.w+b.w);
        double dx=clamp(92*(x-b.x+a.x)-8*(b.vx-a.vx),34)*k;
        double dy=clamp(92*(y-b.y+a.y)-8*(b.vy-a.vy),34)*k;
        double dz=clamp(92*(z-b.z+a.z)-8*(b.vz-a.vz),34)*k;
        b.vx+=dx*b.w;b.vy+=dy*b.w;b.vz+=dz*b.w;
        a.vx-=dx*a.w;a.vy-=dy*a.w;a.vz-=dz*a.w;
    }
    void brace(){
        Point a=j[0],b=j[1],l=j[6],r=j[12];
        double ux=(b.x-a.x)/.441,uy=(b.y-a.y)/.441,uz=(b.z-a.z)/.441;
        double rx=(r.x-l.x)/.754,ry=(r.y-l.y)/.754,rz=(r.z-l.z)/.754;
        double fx=rz*uy-ry*uz,fy=rx*uz-rz*ux,fz=ry*ux-rx*uy;
        double tuck=min(1,age*.24)*(.56+.44*energy);
        // Protect the chin and curl the legs, reaching down before contact.
        muscle(1,2,.47*ux+.12*fx,.47*uy+.12*fy,.47*uz+.12*fz,.71);
        for(int i=3;i<=9;i+=6){
            double side=i==3?-1:1;
            double knee=(.16+.052*side)*tuck;
            muscle(i,i+1,knee*fx-.165*ux,knee*fy-.165*uy,knee*fz-.165*uz,.95);
            muscle(i+1,i+2,-.13*fx-.13*ux,-.13*fy-.13*uy,-.13*fz-.13*uz,.72);
            double reach=.12+.10*max(0,-fy),spread=side*(.17-.1*tuck);
            muscle(i+3,i+4,spread*rx-.14*ux,spread*ry-.14*uy-.07,spread*rz-.14*uz,.6);
            muscle(i+4,i+5,reach*fx-.055*ux,reach*fy-.055*uy-.085,reach*fz-.055*uz,.96);
        }
    }
    void startRise(){
        standX=p.x;standZ=p.z;
        Point a=j[0],b=j[1],l=j[6],r=j[12];
        // Chest direction distinguishes a face-down brace from a back-first sit-up.
        double dz=r.z-l.z,dx=r.x-l.x;
        fold=dz*(b.x-a.x)-dx*(b.z-a.z)>0?1:-1;
        heading=hypot(dx,dz)>.34?atan2(-dz,dx):p.facing;
        if(hypot(b.x-a.x,b.z-a.z)>.16)heading=atan2((a.x-b.x)*fold,(a.z-b.z)*fold);
        lead=j[8].y<j[14].y?-1:1;
        Point hand=j[lead<0?8:14];
        palmX=hand.x;palmZ=hand.z;
        rise=1;
    }
    void drive(int i,double x,double y,double z,double power,double floor){
        double c=cos(heading),s=sin(heading);
        j[i].pull(standX+c*x+s*z,floor+y,standZ+c*z-s*x,power);
    }
    void stand(double floor,double t){
        // Plant one hand, fold a knee under the pelvis, then extend. Keep
        // the feet below the centre of mass during the last third of the rise.
        double ease=t*t*(3-2*t),plant=min(1,t/.32);
        double k=.023+.368*ease;
        double shift=min(1,t/.46);
        shift=shift*shift*(3-2*shift);
        double tuck=sin(PI*ease);
        double lean=.89*fold*(1-ease)*(1-ease)+.44*tuck;
        double lift=sqrt(max(0,1-lean*lean));
        double h=.31+.315*ease-.079*tuck;
        double lateral=.105*lead*tuck*(1.28-.56*ease);
        drive(0,lateral,h,0,k,floor);
        drive(1,lateral,h+.441*lift,-.441*lean,k,floor);
        drive(2,lateral,h+.93*lift,-.93*lean-.045*tuck,k,floor);
        for(int i=3;i<=9;i+=6){
            int side=i==3?-1:1;
            double forward=side==lead?1:-1;
            drive(i,lateral+side*.171,h-.048,0,k,floor);
            drive(i+1,side*(.19+.046*tuck),h-.29+.19*tuck,-(.18+.055*forward)*tuck,k,floor);
            drive(i+2,side*(.2+.04*tuck),.158,-.19*tuck*forward,k*plant,floor);
            drive(i+3,lateral+side*.377,h+.441*lift,-.441*lean,k,floor);
            drive(i+4,side*(.47+.13*tuck),h+.19*lift,-.39*lean,k,floor);
            double release=max(0,(ease-(side==lead?.46:.27))/(side==lead?.54:.73));
            release=release*release*(3-2*release);
            drive(i+5,side*(.52+.07*tuck),.16+.50*release,-.42*lean-.19*tuck,k*plant,floor);
            if(side==lead&&shift<1)j[i+5].pull(palmX,floor+.16,palmZ,.18*plant*(1-shift));
        }
    }
    // An outstretched arm or foot can hit another obstacle before the pelvis.
    static final class Hazard {
        final double[] cx=new double[4],cosine=new double[4],sine=new double[4];
        double cy,cz,w,h,d;
        void update(Object[] a,Object[] prev){
            cy=(double)a[3];cz=(double)a[4];
            w=(double)a[5]*.5;h=(double)a[6]*.5;d=(double)a[7]*.5;
            for(int i=0;i<4;i++){
                double t=(i+1)*.25;
                cx[i]=(double)prev[2]*(1-t)+(double)a[2]*t;
                double angle=(double)prev[8]*(1-t)+(double)a[8]*t;
                cosine[i]=cos(angle);sine[i]=sin(angle);
            }
        }
    }
    void obstacle(Point a,Hazard prop,int step,double plane){
        double z=a.z-prop.cz,w=prop.w,h=prop.h,d=prop.d;
        if(abs(z)>w+d+a.r)return;
        double x=a.x-prop.cx[step],y=a.y-prop.cy;
        if(abs(y)>h+a.r||abs(x)>w+d+a.r)return;
        double c=prop.cosine[step],s=prop.sine[step];
        double u=x*c-z*s,v=x*s+z*c;
        double dx=u-clamp(u,w),dy=y-clamp(y,h),dz=v-clamp(v,d);
        // If the gap under the bar cannot fit this joint, use its side.
        // Repeatedly pushing down into the deck otherwise pins the limb.
        boolean blocked=y<0&&prop.cy-h<plane+2*a.r&&a.y>=plane-.05;
        if(blocked)dy=0;
        double l=sqrt(dx*dx+dy*dy+dz*dz);
        if(l>=a.r)return;
        if(l<.0001){
            // A joint already inside a moving obstacle escapes on its nearest face.
            double X=w-abs(u),Y=blocked?Double.POSITIVE_INFINITY:h-abs(y),Z=d-abs(v);
            dx=dy=dz=0;
            if(X<=Y&&X<=Z)dx=copySign(.001,u);
            else if(Y<=Z)dy=copySign(.001,y);
            else dz=copySign(.001,v);
            l=.001;
        }
        double k=min(.065,a.r-l)/l;
        a.move((dx*c+dz*s)*k,dy*k,(-dx*s+dz*c)*k);
    }
    // Resolve two fallen runners' distal limbs in 3D without adding kinetic
    // energy when the crowd rests. The upper body uses the coarser pair solver.
    private static final int[] LIMBS={4,5,7,8,10,11,13,14};
    void separateLimbs(RushBody other){
        for(int i:LIMBS)for(int k:LIMBS){
            Point a=j[i],b=other.j[k];
            double x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
            double r=a.r+b.r,dd=x*x+y*y+z*z;
            if(dd>=r*r)continue;
            if(dd<1e-10){x=.001;dd=.000001;}
            double dist=sqrt(dd),amount=min(.076,(r-dist)*.83)/(dist*(a.w+b.w));
            a.move(-x*amount*a.w,-y*amount*a.w,-z*amount*a.w);
            b.move(x*amount*b.w,y*amount*b.w,z*amount*b.w);
        }
    }
    void finishContacts(ArcadeMatch.Rush race){
        int passes=1;
        for(var h:race.sweepers)if(abs(h.cz-p.z)<h.w+h.d+1.8){passes=5;break;}
        for(int step=0;step<passes;step++){
            constrain();
            for(Point a:j){
                double plane=race.floorAt(p,a.x,a.z);
                for(var h:race.sweepers)obstacle(a,h,3,plane);
                if(a.y>plane-.52)a.y=max(a.y,plane+a.r);
            }
        }
        p.x=j[0].x;p.z=j[0].z;
        p.y=max(race.floorAt(p,p.x,p.z),j[0].y-.625);
    }
    void step(ArcadeMatch.Rush race,int clock){
        age++;
        boolean touch=false;
        double peak=0;
        int duration=quick?9:13;
        for(int step=0;step<4;step++){
            if(rise==0)brace();
            for(Point a:j){
                a.ox=a.x;a.oy=a.y;a.oz=a.z;
                a.vy-=23*DT;
                double drag=rise>0?.63:1;
                a.move(a.vx*DT*drag,a.vy*DT*drag,a.vz*DT*drag);
            }
            if(rise>0){
                double floor=race.floorAt(p,standX,standZ);
                if(floor< -3||abs(floor-j[0].y)>1.55){rise=0;settled=0;}
                else stand(floor,min(1,(rise+step*.25)/duration));
            }
            for(int pass=0;pass<6;pass++){
                constrain();
                for(Point a:j){
                    double floor=race.floorAt(p,a.x,a.z);
                    if(pass==1||pass==4||pass==5)for(var prop:race.sweepers)obstacle(a,prop,step,floor);
                    if(a.oy>floor-.52)a.y=max(a.y,floor+a.r);
                }
            }
            for(Point a:j){
                double impact=-a.vy;
                a.vx=clamp((a.x-a.ox)*79.56,16);
                a.vy=clamp((a.y-a.oy)*79.56,16);
                a.vz=clamp((a.z-a.oz)*79.56,16);
                double floor=race.floorAt(p,a.x,a.z);
                if(abs(a.y-floor-a.r)<.003){
                    touch=true;peak=max(peak,impact);
                    double friction=rise>0?.54:.91-.18*min(1,support+.08*max(0,age-9));
                    a.vx*=friction;a.vz*=friction;
                    if(impact>3&&rise==0){
                        a.vy=max(a.vy,impact*(.15+.09*energy));p.rebounced=true;
                    }
                }
            }
        }
        Point hip=j[0];
        p.x=hip.x;p.z=hip.z;p.vx=hip.vx;p.vy=hip.vy;p.vz=hip.vz;
        double floor=race.floorAt(p,p.x,p.z);
        p.y=max(floor,hip.y-.625);
        if(peak>3&&(p.landAt==0||clock-p.landAt>5)){p.landAt=clock;p.contactSpeed=peak;}
        p.planted=touch&&floor> -3&&abs(hip.y-floor)<1.35;
        double motion=hypot(j[1].vy,j[0].vy)+.28*hypot(hip.vx,hip.vz);
        support=p.planted?min(1,support+.28):max(0,support-.46);
        if(p.planted&&motion<(quick?10:6.4))settled++;else settled=0;
        if(rise>0){
            if(++rise>duration){
                p.facing=heading;p.body=null;p.down=p.hitAt=0;p.coyote=2;
                p.y=floor;p.vy=0;p.vx*=.18;p.vz*=.18;
                p.guard=max(p.guard,9);p.bumpGuard=12;
                return;
            }
        }else if(p.planted&&((support>=.55&&settled>=(quick?2:3)&&age>=(quick?5:9))||age>24))startRise();
        p.down=rise>0?duration-rise+1:duration+1;
        if(hip.y< -3.1||age>68||race.circuit!=null&&hip.y<race.circuit.road[p.node].y-4.25)race.fall(p);
    }
    // 45 bytes in world axes relative to the network origin, 1/64 m increments.
    byte[] snapshot(){
        byte[] out=new byte[45];int n=0;
        for(Point a:j){
            out[n++]=(byte)round(clamp((a.x-p.x)*64,127));
            out[n++]=(byte)round(clamp((a.y-p.y)*64,127));
            out[n++]=(byte)round(clamp((a.z-p.z)*64,127));
        }
        return out;
    }
}
