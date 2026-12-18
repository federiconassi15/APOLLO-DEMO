#include <algorithm>
#include <cmath>
#include <cstdint>
using namespace std;
using u8=unsigned char;
inline float read(const float*z, int w,int h,float x,float y){
 if(x<0||y<0||x>=w-1||y>=h-1)return 0;
 int i=int(x),j=int(y);float a=x-i,b=y-j;z+=i+w*j;
 return (z[0]+a*(z[1]-z[0]))*(1-b)+(z[w]+a*(z[w+1]-z[w]))*b;
}
// Inverse reprojection of a pinhole camera in the original eye basis.
// Normalised target centres, rectilinear sensor width, transverse baseline in scene units.
extern "C" void project(u8*dst,int W,int H,const u8*src,const float*Z,int w,int h,float cx,float cy,float zoom,float roll,float dx,float dy,float dz,float focus,float lens,float gain,float opacity,float trim,float alphaFloor){
 const float scale=w/(W*zoom),a=cosf(roll)*scale,b=sinf(roll)*scale,F=w*lens;
 const float f=1/focus;
 #pragma omp parallel for schedule(static)
 for(int y=0;y<H;y++){
  float q=y+.5f-cy*H;
  for(int x=0;x<W;x++){
   float p=x+.5f-cx*W,x0=a*p+b*q,y0=-b*p+a*q,u=w*.5f+x0-.5f,v=h*.5f+y0-.5f;
   if(Z){
    const float X=dx*F-dz*x0,Y=dy*F-dz*y0;
    float t=read(Z,w,h,u,v)-f;
    for(int k=0;k<2;k++){
     float test=read(Z,w,h,u+t*X,v+t*Y)-f;
     t+=.75f*(test-t);
    }
    u+=t*X;v+=t*Y;
   }
   if(u<0||v<0||u>=w-1||v>=h-1)continue;
   int I=int(u),J=int(v);float fx=u-I,fy=v-J;
   auto r=src+4*(I+w*J);
   float A=(1-fx)*(1-fy),B=fx*(1-fy),C=(1-fx)*fy,D=fx*fy;
   float m=opacity/255.f*(A*r[3]+B*r[7]+C*r[4*w+3]+D*r[4*w+7]);
   if(m<.002f)continue;
   u8*o=dst+3*(y*W+x);
   for(int c=0;c<3;c++,r++){
    float q=A*r[0]+B*r[4]+C*r[4*w]+D*r[4*w+4];
    q=clamp((q-trim)*gain+alphaFloor,0.f,255.f);
    o[c]=u8(o[c]+(q-o[c])*m+.5f);
   }
  }
 }
}
extern "C" void finish(u8*dst,int W,int H,float fade){
 #pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float a=2.f*x/W-1,b=2.f*y/H-1;
  float v=.56f*a*a+.44f*b*b;
  float k=(y<H/18||y>=H-H/18)?0.f:fade*(1-.185f*v*v-.06f*v);
  auto p=dst+3*(y*W+x);
  for(int j=0;j<3;j++)p[j]=min(255.f,k*max(0.f,(p[j]-.84f)*1.025f)+.5f);
 }
}
