using System.Collections.Generic;using UnityEngine;
// Dòng xe và người đi bộ chạy theo mạng đường thật, đi bên phải, biết nhường xe phía trước.
public class GiaoThong:MonoBehaviour{
  public GameObject[] mauXe,mauOto;public Transform[] nguoiBo;public Mesh[] buoc;public int moiNguoi=8;
  class X{public Transform t;public Duong d;public int e,chieu;public float s,v,vm,r,h;public Vector2 p;public bool oto,bo;public MeshFilter m;public int mau;public float pha,cho;}
  readonly List<X> ds=new();KhuPho k;int soXe,soOto;
  public void Mo(KhuPho kp,bool yeu){k=kp;soXe=yeu?5:11;soOto=yeu?2:5;
    for(int i=0;i<soXe+soOto;i++){bool o=i>=soXe;var l=o?mauOto:mauXe;ds.Add(new X{t=Instantiate(l[i%l.Length],transform).transform,oto=o,r=o?1.1f:.55f,vm=(o?7f:7.5f)+Random.value*2.5f});}
    for(int i=0;i<nguoiBo.Length;i++)ds.Add(new X{t=nguoiBo[i],bo=true,r=.35f,vm=1.15f+Random.value*.3f,m=nguoiBo[i].GetComponent<MeshFilter>(),mau=i%(buoc.Length/moiNguoi)});
    foreach(var x in ds){x.t.gameObject.SetActive(true);Moi(x,new Vector2(900,200),20);}}
  bool Di(Duong d,int chieu)=>(d.f&(chieu>0?8:16))!=0||(d.f&24)==0;
  void Moi(X x,Vector2 gan,float min){for(int n=0;n<80;n++){int e=Random.Range(0,k.duong.Length);var d=k.duong[e];if(d.dai<8||d.c>(x.bo?5:x.oto?5:7)||x.bo&&d.t=="Cầu Quay")continue;float s=Random.value*d.dai;var p=KhuPho.Tai(d,s,out _);float q=(p-gan).magnitude;if(q<min||q>210||!k.Trong(p,-40))continue;x.e=e;x.d=d;x.s=s;x.chieu=Random.value<.5f?1:-1;if(!x.bo&&!Di(d,x.chieu))x.chieu=-x.chieu;x.v=x.vm*.6f;x.p=Dich(x,out x.h);bool vuong=false;foreach(var y in ds)if(y!=x&&y.d!=null&&(y.p-x.p).sqrMagnitude<36)vuong=true;if(!vuong)return;}}
  Vector2 Dich(X x,out float h){var p=KhuPho.Tai(x.d,Mathf.Clamp(x.s,0,x.d.dai),out var g);g*=x.chieu;h=Mathf.Atan2(g.y,g.x);float o=x.bo?x.d.w/2+1.35f:(x.d.w<5?x.d.w*.2f:x.d.w*.25f);return p+new Vector2(g.y,-g.x)*o;}
  void Re(X x){int n=x.chieu>0?x.d.b:x.d.a;if(x.bo){x.chieu=-x.chieu;return;}
    int chon=-1,ch=1,dem=0;foreach(int e in k.nut[n]){if(e==x.e)continue;var d=k.duong[e];if(d.c>(x.oto?5:7))continue;int c=d.a==n?1:-1;if(!Di(d,c))continue;int w=d.c<5?4:1;dem+=w;if(Random.Range(0,dem)<w){chon=e;ch=c;}}
    if(chon<0){x.d=null;return;}x.e=chon;x.d=k.duong[chon];x.chieu=ch;x.s=ch>0?0:x.d.dai;}
  public void Buoc(XeMay me,float dt,bool choi){
    foreach(var x in ds){
      if(x.d==null||(x.p-me.p).sqrMagnitude>240*240){Moi(x,me.p,choi?70:25);if(x.d==null)continue;x.t.position=KhuPho.U(x.p,KhuPho.Cao(x.p.x,x.p.y));}
      float muon=x.vm;Vector2 f=new(Mathf.Cos(x.h),Mathf.Sin(x.h));
      if(!x.bo){foreach(var y in ds)if(y!=x&&y.d!=null)muon=Mathf.Min(muon,Truoc(x,f,y.p,y.r,y.v*Mathf.Cos(y.h-x.h)));if(choi)muon=Mathf.Min(muon,Truoc(x,f,me.p,.5f,me.v*Mathf.Cos(me.h-x.h)));
        if(muon<.3f){x.cho+=dt;if(x.cho>7&&(x.p-me.p).sqrMagnitude>900){x.cho=0;Moi(x,me.p,70);continue;}if(x.cho>5)muon=1.5f;}else x.cho=0;}
      x.v=Mathf.MoveTowards(x.v,muon,(muon<x.v?9:2.6f)*dt);x.s+=x.v*x.chieu*dt;if(x.s<0||x.s>x.d.dai){Re(x);if(x.d==null)continue;}
      var q=Dich(x,out float hh);x.p=Vector2.MoveTowards(x.p,q,(x.v*1.35f+.05f)*dt+((q-x.p).magnitude>4?(q-x.p).magnitude*dt:0));x.h+=Mathf.DeltaAngle(x.h*57.29578f,hh*57.29578f)/57.29578f*(1-Mathf.Exp(-5*dt));
      x.t.SetPositionAndRotation(KhuPho.U(x.p,KhuPho.Cao(x.p.x,x.p.y)+.04f),KhuPho.Q(x.h));
      if(x.bo){x.pha+=x.v*dt/1.35f;x.m.sharedMesh=buoc[x.mau*moiNguoi+(int)(Mathf.Repeat(x.pha,1)*moiNguoi)%moiNguoi];}
      if(choi&&Mathf.Abs(KhuPho.Cao(x.p.x,x.p.y)-me.z)<1.5f){for(int i=x.oto?-1:0;i<=(x.oto?1:0);i++){Vector2 c=x.p+f*(i*1.35f),n=me.p-c;float d=n.magnitude;if(d<x.r+.45f&&d>.01f){n/=d;me.p=c+n*(x.r+.46f);if(Mathf.Abs(me.v)>2.2f)me.Day(n,Mathf.Abs(me.v)/10);else me.v*=.5f;x.v*=.3f;}}}}}
  static float Truoc(X x,Vector2 f,Vector2 p,float r,float vy){Vector2 d=p-x.p;float t=Vector2.Dot(d,f),n=Mathf.Abs(d.x*f.y-d.y*f.x);float dai=x.oto?2.6f:1.1f;if(t<0||t>14||n>x.r+r+.15f)return 99;return Mathf.Max(0,(t-dai-r-1.4f)*1.1f+Mathf.Max(0,vy)*.6f);}
}
