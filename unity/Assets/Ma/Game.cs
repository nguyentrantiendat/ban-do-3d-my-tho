using System.Runtime.InteropServices;using UnityEngine;
// Ca chạy xe ôm du lịch: đón khách, chở tới điểm hẹn trước khi hết giờ, đủ 5 chuyến là xong ca. Giao diện do trang web vẽ.
public class Game:MonoBehaviour{
  public TextAsset duLieu;public XeMay xe;public MayQuay quay;public GiaoThong giao;public GameObject[] khachDung,khachNgoi;public Transform cot;public Renderer cotVe;
  public const int CHUYEN=5;
  enum Pha{Cho,Don,Tra,Het}Pha pha;KhuPho k;int kh,den,truoc=-1,chuyen,va;float gio,dung,gui,tenT,ga,lai;bool nghi,tuDo;int tien,khachSo;string duongTen="",cu="";float gaW,laiW;
#if UNITY_WEBGL&&!UNITY_EDITOR
  [DllImport("__Internal")]static extern void GuiWeb(string s);
#else
  static void GuiWeb(string s){}
#endif
  [System.Serializable]struct TT{public string ev,ten,duong;public int pha,tien,chuyen,va,sao;public float x,y,h,v,gio,mx,my;public bool mot,tudo;}
  void Start(){Application.targetFrameRate=-1;k=new KhuPho(duLieu.text);giao.Mo(k,Application.isMobilePlatform);xe.khiVa=l=>{quay.Rung(l);if(pha==Pha.Don||pha==Pha.Tra){va++;if(!tuDo)gio=Mathf.Max(0,gio-2);}Gui("va");};
    foreach(var g in khachDung)g.SetActive(false);foreach(var g in khachNgoi)g.SetActive(false);cot.gameObject.SetActive(false);xe.Dat(DauXe,DauH);Gui("san");}
  static readonly Vector2 DauXe=new(904.5f,205);const float DauH=1.52f;
  // lệnh từ trang web: batdau | tudo | goc | nghi | tiep | nut:ga,lai,trượt
  public void Lenh(string s){
    if(s.StartsWith("nut:")){var a=s.Substring(4).Split(',');gaW=int.Parse(a[0]);laiW=int.Parse(a[1]);return;}
    if(s=="goc"){quay.trong_=!quay.trong_;xe.nguoi.SetActive(!quay.trong_);Gui("goc");}
    else if(s=="nghi"){nghi=true;}else if(s=="tiep")nghi=false;
    else if(s=="batdau"||s=="tudo"){nghi=false;tuDo=s=="tudo";tien=chuyen=va=0;truoc=-1;xe.Dat(DauXe,DauH);xe.khoa=false;quay.VeXe();foreach(var g in khachNgoi)g.SetActive(false);gio=25;KhachMoi();}}
  void KhachMoi(){int n=0;do kh=Random.Range(0,k.diem.Length);while(n++<60&&(kh==truoc||Kc(kh)<60||chuyen==0&&Kc(kh)>150));foreach(var g in khachDung)g.SetActive(false);khachSo=Random.Range(0,khachDung.Length);var d=k.diem[kh];var q=khachDung[khachSo];q.SetActive(true);Vector2 h=new(d.hx,d.hy),m=new Vector2(d.x,d.y)-h;q.transform.SetPositionAndRotation(KhuPho.U(h,KhuPho.Cao(h.x,h.y)+.04f),KhuPho.Q(Mathf.Atan2(m.y,m.x)));gio+=Kc(kh)*.2f;pha=Pha.Don;Cot(d,new Color(1,.72f,.15f));Gui("moi");}
  // quãng đường ước lượng: khác bờ kênh thì phải vòng qua Cầu Quay
  float Kc(int i){Vector2 a=new(k.diem[i].x,k.diem[i].y),b=xe.p,t=new(905,96),d=new(985,91);if(a.x<943==b.x<943)return(a-b).magnitude;if(a.x>943)(a,b)=(b,a);return(a-t).magnitude+80+(b-d).magnitude;}
  void Cot(Diem d,Color c){cot.gameObject.SetActive(true);cot.position=new Vector3(d.x,KhuPho.Cao(d.x,d.y)+.05f,d.y);cotVe.material.SetColor("_Mau",c);}
  void Update(){float dt=Mathf.Min(Time.deltaTime,.05f);if(nghi){gui=0;return;}
    bool choi=pha==Pha.Don||pha==Pha.Tra;
    if(choi){float g=(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow)?1:0)-(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow)?1:0)+gaW,l=(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow)?1:0)-(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow)?1:0)+laiW;
      xe.ga=Mathf.Clamp(g,-1,1);lai=Mathf.MoveTowards(lai,Mathf.Clamp(l,-1,1),(Mathf.Abs(l)>.1f?4:8)*dt);xe.lai=lai;if(Input.GetKey(KeyCode.Space))xe.ga=xe.v>.2f?-1:0;
      {var c=k.diem[pha==Pha.Don?kh:den];float xa=(new Vector2(c.x,c.y)-xe.p).magnitude;xe.toiDa=Mathf.Clamp(3.5f+(xa-6)*.6f,3.5f,XeMay.MAX);}
      if(Input.GetKeyDown(KeyCode.C))Lenh("goc");xe.Buoc(k,dt);}
    else{xe.ga=xe.lai=0;if(pha==Pha.Het){xe.khoa=true;xe.Buoc(k,dt);}}
    giao.Buoc(xe,dt,choi);
    if(choi){var d=k.diem[pha==Pha.Don?kh:den];bool toi=(new Vector2(d.x,d.y)-xe.p).magnitude<7.5f&&Mathf.Abs(xe.v)<5;dung=toi?dung+dt:0;
      if(dung>.35f){dung=0;if(pha==Pha.Don)Don();else Tra();}
      if(!tuDo&&pha!=Pha.Het&&(gio-=dt)<=0){gio=0;Het(false);}}
    if((tenT-=dt)<0){tenT=.4f;duongTen=k.Ten(xe.p);}if((gui-=dt)<0){gui=.1f;Gui("");}}
  void LateUpdate(){if(nghi)return;float dt=Mathf.Min(Time.deltaTime,.05f);if(pha==Pha.Cho)quay.Luon(dt);else quay.Theo(k,dt);}
  void Don(){khachDung[khachSo].SetActive(false);khachNgoi[khachSo].SetActive(true);truoc=kh;int n=0;do den=Random.Range(0,k.diem.Length);while(n++<80&&(den==kh||Kc(den)<130));gio+=9+Kc(den)*.2f;pha=Pha.Tra;Cot(k.diem[den],new Color(.25f,.85f,1));Gui("don");}
  void Tra(){khachNgoi[khachSo].SetActive(false);var a=k.diem[kh];var b=k.diem[den];tien+=Mathf.RoundToInt(10+(new Vector2(a.x-b.x,a.y-b.y)).magnitude*.1f)*1000;chuyen++;truoc=den;Gui("tra");if(!tuDo&&chuyen>=CHUYEN)Het(true);else{gio+=6;KhachMoi();}}
  void Het(bool xong){pha=Pha.Het;cot.gameObject.SetActive(false);foreach(var g in khachDung)g.SetActive(false);Gui(xong?"thang":"thua");}
  void Gui(string ev){var d=pha==Pha.Tra?k.diem[den]:pha==Pha.Don?k.diem[kh]:null;
    var s=JsonUtility.ToJson(new TT{ev=ev,ten=d?.ten??"",duong=duongTen,pha=(int)pha,tien=tien,chuyen=chuyen,va=va,sao=va<=2?3:va<=6?2:1,x=xe.p.x,y=xe.p.y,h=xe.h,v=Mathf.Abs(xe.v)*3.6f,gio=gio,mx=d?.x??0,my=d?.y??0,mot=quay.trong_,tudo=tuDo});if(s!=cu||ev!="")GuiWeb(cu=s);}
}
