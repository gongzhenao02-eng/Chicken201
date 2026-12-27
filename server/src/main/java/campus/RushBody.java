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
    double standX,standZ,heading,fold;
    RushBody(Player player){
        p=player;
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
            double spin=p.spin*.79;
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
        standX+=x;standZ+=z;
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
    void startRise(){
        standX=p.x;standZ=p.z;
        Point a=j[0],b=j[1],l=j[6],r=j[12];
        // Chest direction distinguishes a face-down brace from a back-first sit-up.
        double dz=r.z-l.z,dx=r.x-l.x;
        fold=dz*(b.x-a.x)-dx*(b.z-a.z)>0?1:-1;
        heading=hypot(dx,dz)>.34?atan2(-dz,dx):p.facing;
        if(hypot(b.x-a.x,b.z-a.z)>.16)heading=atan2((a.x-b.x)*fold,(a.z-b.z)*fold);
        rise=1;
    }
    void drive(int i,double x,double y,double z,double power,double floor){
        double c=cos(heading),s=sin(heading);
        j[i].pull(standX+c*x+s*z,floor+y,standZ+c*z-s*x,power);
    }
    void stand(double floor,double t){
        double k=.032+.39*t*t;
        double tuck=sin(t*PI),push=min(1,t*1.72),lean=(1-push)*fold+.32*tuck;
        double h=.32+.305*t*t;
        double lift=sqrt(max(0,1-lean*lean));
        drive(0,0,h,0,k,floor);
        drive(1,0,h+.441*lift,-.441*lean,k,floor);
        drive(2,0,h+.93*lift,-.93*lean,k,floor);
        for(int i=3;i<=9;i+=6){
            int side=i==3?-1:1;
            drive(i,side*.171,h-.048,0,k,floor);
            drive(i+1,side*.19,h-.295+.119*tuck,-.19*tuck,k,floor);
            drive(i+2,side*.2,.155,.22*tuck*side,k,floor);
            drive(i+3,side*.377,h+.441*lift,-.441*lean,k,floor);
            drive(i+4,side*(.47+.1*tuck),h+.22*lift,-.39*lean,k,floor);
            drive(i+5,side*(.52+.11*tuck),.16+.45*t*t,-.49*lean-.22*tuck,k,floor);
        }
    }
    // An outstretched arm or foot can hit another obstacle before the pelvis.
    void obstacle(Point a,Object[] prop){
        String kind=(String)prop[1];
        if(!kind.equals("bar")&&!kind.equals("cart")&&!kind.equals("fruit"))return;
        double x=a.x-(double)prop[2],y=a.y-(double)prop[3],z=a.z-(double)prop[4];
        double w=(double)prop[5]*.5,h=(double)prop[6]*.5,d=(double)prop[7]*.5;
        if(abs(y)>h+a.r||abs(z)>w+d+a.r)return;
        double c=cos((double)prop[8]),s=sin((double)prop[8]);
        double u=x*c-z*s,v=x*s+z*c;
        double dx=u-clamp(u,w),dy=y-clamp(y,h),dz=v-clamp(v,d);
        double l=sqrt(dx*dx+dy*dy+dz*dz);
        if(l>=a.r||l<.0001)return;
        double k=min(.045,a.r-l)/l;
        a.move((dx*c+dz*s)*k,dy*k,(-dx*s+dz*c)*k);
    }
    void step(ArcadeMatch.Rush race,int clock){
        age++;
        boolean touch=false;
        double peak=0;
        int duration=quick?8:12;
        for(int step=0;step<4;step++){
            for(Point a:j){
                a.ox=a.x;a.oy=a.y;a.oz=a.z;
                a.vy-=23*DT;
                double drag=rise>0?.63:1;
                a.move(a.vx*DT*drag,a.vy*DT*drag,a.vz*DT*drag);
            }
            if(rise>0){
                double floor=race.floorAt(standX,standZ);
                if(floor< -3||abs(floor-j[0].y)>1.55){rise=0;settled=0;}
                else stand(floor,min(1,(rise+step*.25)/duration));
            }
            for(int pass=0;pass<6;pass++){
                constrain();
                for(Point a:j){
                    if(pass==2&&rise==0&&age>2)for(Object[] prop:race.obstacles)obstacle(a,prop);
                    double floor=race.floorAt(a.x,a.z);
                    if(a.oy>floor-.52)a.y=max(a.y,floor+a.r);
                }
            }
            for(Point a:j){
                double impact=-a.vy;
                a.vx=clamp((a.x-a.ox)*79.56,16);
                a.vy=clamp((a.y-a.oy)*79.56,16);
                a.vz=clamp((a.z-a.oz)*79.56,16);
                double floor=race.floorAt(a.x,a.z);
                if(abs(a.y-floor-a.r)<.003){
                    touch=true;peak=max(peak,impact);
                    a.vx*=.77;a.vz*=.77;
                    if(impact>3&&rise==0){
                        a.vy=max(a.vy,impact*.27);p.rebounced=true;
                    }
                }
            }
        }
        Point hip=j[0];
        p.x=hip.x;p.z=hip.z;p.vx=hip.vx;p.vy=hip.vy;p.vz=hip.vz;
        double floor=race.floorAt(p.x,p.z);
        p.y=max(floor,hip.y-.625);
        if(peak>3&&(p.landAt==0||clock-p.landAt>5)){p.landAt=clock;p.contactSpeed=peak;}
        p.planted=touch&&floor> -3&&abs(hip.y-floor)<1.35;
        if(p.planted)settled++;else settled=0;
        if(rise>0){
            if(++rise>duration){
                p.facing=heading;p.body=null;p.down=p.hitAt=0;p.coyote=2;
                p.y=floor;p.vy=0;p.vx*=.18;p.vz*=.18;
                p.guard=max(p.guard,9);p.bumpGuard=12;
                return;
            }
        }else if(settled>=(quick?2:5)&&age>=(quick?6:10)||age>27&&p.planted)startRise();
        p.down=rise>0?duration-rise+1:duration+1;
        if(hip.y< -3.1||age>68)race.fall(p);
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
