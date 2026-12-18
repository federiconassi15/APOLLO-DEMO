#include <cmath>
#include <algorithm>
using namespace std;
struct Vec {
 double x,y,z;
 Vec operator*(double k) const{return {x*k,y*k,z*k};}
 Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
 double dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
 Vec normal()const{return *this*(1/sqrt(dot(*this)));}
};
double sat(double a){return min(1.,max(0.,a));}
double tex(const unsigned char*img,double u,double v,int c,int k){
 u=(u-floor(u))*8192;v=sat(v)*4094;
 int i=int(u),j=int(v);double f=u-i,g=v-j;
 int a=(i+j*8192)*c+k,b=(((i+1)&8191)+j*8192)*c+k;
 return ((1-g)*((1-f)*img[a]+f*img[b])+g*((1-f)*img[a+8192*c]+f*img[b+8192*c]))/255;
}
extern "C" void earth(unsigned char* rgb,float* depth,int W,int H,const unsigned char* land,const unsigned char* cloud,double longitude,double latitude,double alt,double pitch,double roll){
 double R=6371.,rc=R+alt,phi=acos(R/rc)+pitch;
 Vec pos={0,0,rc},forward={0,cos(phi),-sin(phi)},up={0,sin(phi),cos(phi)},right={1,0,0};
 Vec sun=Vec{-.45,.83,.329}.normal();
 double k=tan(.565);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  double x=(2.*i/W-1)*k,y=(H-2.*j)/W*k;
  Vec d=(forward+right*(x*cos(roll)-y*sin(roll))+up*(y*cos(roll)+x*sin(roll))).normal();
  int idx=i+j*W;
  double T=-pos.dot(d), closest=rc*rc-T*T;
  double limb=sqrt(closest)-R;if(limb>99||T<0)continue;
  double l=sqrt((R+99)*(R+99)-closest);
  double t0=T-l, t1=limb<=0 ? T-sqrt(R*R-closest) : T+l;
  Vec a=pos+d*t1;Vec N=a.normal();double light=sat(N.dot(sun)), mu=sat(-N.dot(d));
  depth[idx]=float(limb>0?T:t1);
  double path=0,fog=0;double dt=(t1-t0)/32;
  // Spherical single-scatter optical depth. Exponential molecular and aerosol scale heights in km.
  for(int m=0;m<32;m++){
   double t=t0+(m+.5)*dt-T,h=sqrt(closest+t*t)-R;
   double v=exp(-h/8.25);path+=dt*v;fog+=dt*pow(v,5.25);
  }
  double u=.5+(longitude+atan2(N.x,N.z*cos(latitude)-N.y*sin(latitude)))/(2*M_PI);
  double v=.5-asin(N.y*cos(latitude)+N.z*sin(latitude))/M_PI;
  double clouds=tex(cloud,u,v,1,0);
  double height=3.0+9*clouds;
  double vary=tex(cloud,u*6.456,v*6.332-floor(v*6.332),1,0);
  double fine=tex(cloud,u*27.3,.51+v*.85,1,0);
  double small=tex(cloud,u*9.01,.26+v*.77,1,0);
  double cov=sat((clouds-.055)*1.08 +(.34*(vary-.51)+.21*(small-.45)+.13*(fine-.48))*sqrt(clouds));
  double parallax=.0013*clouds/(mu+.16);
  double detail=tex(cloud,u*14.432+.01,fmod(v*13.837,1.)*.37+.32,1,0);
  double high=tex(cloud,u*61.47+.884,fmod(v*61.47,1.)*.72+.121,1,0);
  double shadow=tex(cloud,u-.00042+parallax*N.x,v-.000625-parallax,1,0);
  double dome=tex(cloud,u+parallax*N.x,v-parallax,1,0);
  cov=sat(.66*cov+.34*dome+(.44*(detail-.35)+.14*(high-.52))*sqrt(cov)*(1-cov*.61));
  shadow+=.3*(vary-.4)+.29*(detail-.47);
  double glint=pow(sat(2*N.dot(sun)*mu+sun.dot(d)),63);
  double tg=pow(sat(2*N.dot(sun)*mu+sun.dot(d)),13);
  double sampleLight=sqrt(light);
  double night=sat((light+.014)*5);
  for(int b=0;b<3;b++){
   double map=tex(land,u,v,3,b);
   double soil=sat((map-.943*clouds)/max(1.-clouds,.017));
   double sea=(b==0?.009:b==1?.053:.104);
   double ref=max(sea,soil*.70+sea*.32);
   double texvol=pow(ref,2.1)*(.21+.91*light)*(1-.73*shadow)+(.82*glint+.14*tg)*(.38+.55*(1.-shadow));
   double cl=1.07*pow(cov,1.56)*(.31+sampleLight*1.14)*(.73+.51*sat((clouds-shadow)*3+.4));
   double spec=texvol*(1-cov)+cl;
   double tau=path*(b==0?.0052:b==1?.0123:.0286)+fog*.015;
   double trans=exp(-tau);
   double air=(b==0?.074:b==1?.257:.512)*(.26+.91*light);
   double tint=1-exp(-fog*.025);
   double value=night*(limb>0?0:spec)*trans+night*(1-trans)*air;
   value+=.116*tint*light;
   if(limb>0)value*=.9*exp(-limb/24);
   double q=pow(max(0.,value),.493);
   rgb[idx*3+b]=int(255*sat(q*(1.17-.204*sat(q))-.016));
  }
 }
}
