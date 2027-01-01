using UnityEngine;
// Xe của người chơi: lái kiểu arcade, nghiêng khi cua, trượt bằng phanh tay, trượt dọc tường khi va.
public class XeMay:MonoBehaviour{
  public Transform than;public GameObject nguoi;public Transform yenSau;
  [HideInInspector]public Vector2 p;[HideInInspector]public float h,v,z;[HideInInspector]public float ga,lai;[HideInInspector]public bool truot,khoa;
  public float vuaVa;public System.Action<float> khiVa;float nghieng,chuc,lech,quay;
  public void Dat(Vector2 q,float g){p=q;h=g;v=0;quay=lech=nghieng=0;z=KhuPho.Cao(p.x,p.y);Ve(1);}
  public void Buoc(KhuPho k,float dt){
    float g=khoa?0:ga;if(khoa)v=Mathf.MoveTowards(v,0,14*dt);
    if(g>0)v+=(v<0?13:6.6f*(1-Mathf.Clamp01(v/16.5f)))*g*dt;else if(g<0)v+=(v>0?-13:-4)*-g*dt;else v=Mathf.MoveTowards(v,0,1.7f*dt);
    if(truot)v=Mathf.MoveTowards(v,0,5*dt);v=Mathf.Clamp(v,-3,16.5f);
    float n=-lai*Mathf.Clamp(v/3.2f,-1,1)*(2.3f/(1+Mathf.Abs(v)/9))*(truot&&v>4?1.55f:1);quay=Mathf.Lerp(quay,n,1-Mathf.Exp(-9*dt));h+=quay*dt;
    lech=Mathf.Lerp(lech,truot&&v>4?-quay*.34f:0,1-Mathf.Exp(-5*dt));
    Vector2 d=new(Mathf.Cos(h+lech),Mathf.Sin(h+lech));int m=Mathf.CeilToInt(Mathf.Abs(v)*dt/.25f);vuaVa-=dt;
    for(int i=0;i<m;i++){Vector2 q=p+d*(v*dt/m);float cz=KhuPho.Cao(q.x,q.y);Vector2 o=Vector2.zero;
      if(Mathf.Abs(cz-z)>.45f){o=-d;v*=-.2f;Cham(.6f);break;}
      o=k.Day(ref q,.5f);p=q;z=KhuPho.Cao(p.x,p.y);
      if(o!=Vector2.zero){float c=Mathf.Max(0,-Vector2.Dot(o,d*Mathf.Sign(v)));if(c>.25f){if(Mathf.Abs(v)*c>3.5f)Cham(Mathf.Abs(v)*c/12);v*=1-c*(c>.75f?1.15f:.55f);}}}
    Ve(1-Mathf.Exp(-12*dt));}
  public void Day(Vector2 huong,float luc){v*=-.25f;p+=huong*.35f;Cham(luc);}
  void Cham(float l){if(vuaVa>0)return;vuaVa=.7f;khiVa?.Invoke(Mathf.Clamp01(l));}
  void Ve(float a){Vector2 f=new(Mathf.Cos(h),Mathf.Sin(h));float zf=KhuPho.Cao(p.x+f.x*.6f,p.y+f.y*.6f),zb=KhuPho.Cao(p.x-f.x*.6f,p.y-f.y*.6f);float dz=Mathf.Abs(zf-zb)>.6f?0:Mathf.Atan2(zf-zb,1.2f);chuc=Mathf.Lerp(chuc,dz*Mathf.Rad2Deg,a);nghieng=Mathf.Lerp(nghieng,Mathf.Clamp(quay*v*3.4f,-32,32),a*.6f);
    transform.SetPositionAndRotation(KhuPho.U(p,z+.05f),KhuPho.Q(h));than.localRotation=Quaternion.Euler(-nghieng,0,chuc);}
}
