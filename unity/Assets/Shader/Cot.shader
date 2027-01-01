Shader "MyTho/Cot"{Properties{_Mau("Màu",Color)=(1,.75,.2,1)}SubShader{Tags{"RenderPipeline"="UniversalPipeline" "Queue"="Transparent" "RenderType"="Transparent"}Cull Off ZWrite Off Blend SrcAlpha One Pass{
HLSLPROGRAM
#pragma vertex v
#pragma fragment f
#include "Phu.hlsl"
struct O{float4 p:SV_POSITION;float y:TEXCOORD0;};O v(float3 p:POSITION){O o;o.p=TransformObjectToHClip(p);o.y=p.y;return o;}
half4 f(O i):SV_Target{float a=pow(saturate(1-i.y),1.6)*.55*(.82+.18*sin(_Time.y*3-i.y*14));return half4(_Mau.rgb,a);}
ENDHLSL}}}
