Shader "MyTho/Troi"{SubShader{Tags{"Queue"="Background" "RenderType"="Background" "PreviewType"="Skybox"}Cull Off ZWrite Off Pass{
HLSLPROGRAM
#pragma vertex v
#pragma fragment f
#include "Phu.hlsl"
struct O{float4 p:SV_POSITION;float3 d:TEXCOORD0;};O v(float3 p:POSITION){O o;o.p=TransformObjectToHClip(p);o.d=p;return o;}
half4 f(O i):SV_Target{float3 d=normalize(i.d);float z=max(d.y,0);float3 c=lerp(CHAN,TROI,pow(saturate(z*1.5),.6));float2 q=d.xz/(z+.16);float m=ns(q*1.3+_Time.y*.008)*.55+ns(q*3.1)*.28+ns(q*7)*.17;c=lerp(c,float3(.98,.98,.97),smoothstep(.5,.76,m)*smoothstep(.02,.22,z)*.85);float s=max(dot(d,_MainLightPosition.xyz),0);c+=float3(1,.9,.7)*(pow(s,600)*2+pow(s,12)*.12);return half4(lin(c),1);}
ENDHLSL}}}
