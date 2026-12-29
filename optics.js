// Right lens in the local 1000 by 500 deck coordinate system, then mirrored.
// Each housing has its own perimeter, dark mask, reflector and illuminated optic.
import {golfTier,GOLF_ART} from './golf-art.js'
export const housings=[
 'M688 82 Q769 79 842 69 L988 48 Q1005 47 1004 66 L1002 154 Q980 164 943 145 L895 134 L808 132 Q781 131 758 121 L693 94 Q684 90 688 82Z',
 'M709 82 Q706 73 717 70 L837 53 Q860 25 929 24 Q965 28 982 55 L1006 137 L998 161 Q959 145 920 144 L765 145 Q728 145 715 105Z',
 'M739 101 Q857 96 949 40 Q979 25 995 55 L1006 153 L996 166 L901 157 L810 150 Q768 148 752 138 Q733 129 739 101Z',
 'M714 95 L808 88 Q846 84 870 65 L934 32 Q963 23 982 52 L1006 130 L999 167 Q912 185 799 180 Q766 179 744 156 L714 123 Q708 113 714 95Z',
 'M714 113 Q779 102 833 85 L960 40 Q984 34 993 61 L1007 132 L996 158 L885 151 L767 142 Q735 138 714 113Z',
 'M730 99 L903 87 L982 74 Q992 77 997 98 L1004 185 Q1001 204 981 202 L791 172 Q776 170 766 154Z'
]
export function optics(g,id,brake,tools,m={},special=false){
 const {grad,ellipse,side}=tools
 const shape=(s,f=null,l=null,w=2)=>{
  const p=new Path2D(s)
  g.lineJoin='round';g.lineCap='round'
  if(f){g.fillStyle=f;g.fill(p)}
  if(l){g.strokeStyle=l;g.lineWidth=w;g.stroke(p)}
 }
 const ink='#110c15',wine='#400f19',steel=grad(86,143,'#7c828a','#ece9de','#a2a8b3','#5a5560')
 const edge=brake?'#ff2113':'#a80814',core=brake?'#ffb077':'#ff3728'
 function led(s,w=9,dim=0){
  g.save()
  if(dim)g.globalAlpha=dim
  g.shadowColor=brake?'#ff2e12':'#d7111e';g.shadowBlur=brake?17:4
  shape(s,null,edge,w+4);g.shadowBlur=0
  shape(s,null,brake?'#ff4721':'#e91d20',w);shape(s,null,core,w*.42)
  if(brake)shape(s,null,'#ffe9bb',w*.18)
  g.restore()
 }
 const lit=brake?'#ff6539':'#ba1d1b',hot=brake?'#ffb581':'#fa3025'
 const m2=m.series==='G87',cla=m.series==='C118',golf=id===6
 const lens=m.series==='E82'?'M725 75 Q735 61 766 60 L883 51 Q967 40 987 66 L1004 146 Q996 175 973 182 L862 193 Q833 194 811 178 L733 153Z':golf?'M660 142 Q704 115 770 105 L880 90 L958 80 Q990 77 1003 91 L1005 160 Q980 181 936 189 L814 200 Q748 202 702 184 Q665 176 660 142Z':
  id===3?'M753 85 L816 77 L878 44 L967 38 L993 64 L1005 147 L964 170 L810 157 L758 131 Q746 124 753 85Z':
  cla?'M688 107 Q798 99 916 56 L978 37 Q997 38 1003 71 L1005 119 Q975 149 908 145 L775 137 Q716 134 688 107Z':housings[id]
 side(()=>{
  g.save()
  // Bevel, perimeter seal and dark tint.
  g.translate(0,4);shape(lens,null,'#ffffff60',6);g.translate(0,-4)
  const gt=golf?golfTier(m):0
  const smoked=golf&&(gt>0||special)
  if(golf){
   // Mk8.5 IQ.LIGHT style: a smoked horizontal housing with three stacked,
   // individually broken LED blades and an upright outer return.
   shape(lens,grad(56,204,smoked?'#120d17':'#4b121c',smoked?'#24101a':'#8a1c23',smoked?'#0d0c14':'#360d17',smoked?'#361222':'#6d151d'),ink,5)
  }else{
   shape(lens,grad(39,173,'#140f19','#4b131d','#2c0b14','#69161a','#1f0c13'),ink,5)
  }
  g.clip(new Path2D(lens))
  if(golf){
   // Dark inner mask keeps the outer lens perimeter red while the LED blades sit in a dark tunnel.
   shape('M672 143 Q718 117 788 106 L886 92 L958 84 Q988 82 997 94 L998 151 Q972 172 934 180 L814 191 Q750 194 704 176 Q676 167 672 143Z',grad(60,200,smoked?'#3c101b':'#74171f',smoked?'#190b13':'#a32224',smoked?'#160a12':'#520e17'),'#250a11',2.4)
   // Three rows of broken LED segments, each block slanted to follow the lens taper.
   const blade=(pts,c1,c2,stroke)=>{
    shape(pts,grad(95,185,c1,c2),stroke||'#300a12',2.1)
   }
   const top=brake?'#ff8a50':'#d92a24', mid=brake?'#ff6f3e':'#bd1c1e', low=brake?'#ff5c34':'#97161c'
   // Upper row
   blade('M730 123 L802 113 L811 128 L739 140Z',top,mid)
   blade('M823 111 L895 101 L903 116 L832 127Z',top,mid)
   blade('M916 99 L972 92 L981 108 L925 117Z',top,mid)
   // Middle row
   blade('M708 143 L791 131 L799 147 L716 160Z',mid,hot)
   blade('M810 129 L888 118 L896 134 L818 146Z',mid,hot)
   blade('M906 116 L966 109 L974 124 L914 132Z',mid,hot)
   // Lower row
   blade('M707 166 L776 155 L783 170 L716 182Z',low,mid)
   blade('M794 153 L862 144 L869 158 L802 169Z',low,mid)
   blade('M880 142 L930 136 L938 148 L888 156Z',low,mid)
   // Bright inner cores on each blade (drawn again when braking with glow).
   g.save();g.globalCompositeOperation='lighter'
   const core=brake?'#ffd2a0':'#ff7a5c'
   for(const q of [
    'M746 127 L797 119 L801 125 L750 134Z','M838 115 L890 107 L894 113 L842 122Z','M930 103 L968 98 L972 104 L934 110Z',
    'M723 147 L786 138 L790 144 L727 154Z','M825 133 L883 125 L887 131 L829 140Z','M921 120 L962 115 L966 121 L925 127Z',
    'M722 170 L771 162 L775 168 L726 177Z','M808 157 L857 150 L861 156 L812 164Z','M894 146 L927 141 L930 146 L897 152Z'
   ])shape(q,core+'66')
   g.restore()
   // Outer vertical return and lower reflectors.
   shape('M980 86 L999 95 L1001 147 L993 160 L975 165 L963 153 L961 120 L968 102Z',grad(86,165,top,mid,low),'#3b0b14',2.4)
   shape('M982 99 L991 102 L993 148 L981 156 L972 149 L970 120Z',core+'88')
   // Thin illuminated eyebrow tying the three rows together.
   led('M684 147 Q742 132 812 123 L934 102 L994 92',5.4)
   led('M702 188 L808 178 L922 164 L986 150',3.9,.8)
   // Reverse lamp cell tucked into the inner lower corner.
   shape('M714 177 L758 170 L766 181 L728 188Z',brake?'#fff0d8':'#d7e2e4','#7f8a91',1.6)
   for(let i=0;i<4;i++)shape('M'+(724+i*9)+' 175 l1 10',null,'#7d8990',1.5)
   // Tiny version marker inside the outer edge: red for GTI, blue for R.
   if(gt===1)shape('M936 170 L956 166 L958 172 L938 176Z',GOLF_ART.red)
   else if(gt===2)shape('M936 170 L956 166 L958 172 L938 176Z',GOLF_ART.sky)
   shape('M651 66 Q767 117 1015 43 L1007 56 Q767 123 651 73Z','#fff0ea1c')
   if(brake){g.globalCompositeOperation='lighter';shape(lens,'#f811092c')}
   g.restore()
   return
  }
  if(m2){
   shape('M754 85 L832 79 L946 36 L998 60 L1003 137 L953 155 L840 146 L793 124Z',grad(51,157,'#591921','#200d14','#68151a','#310c16'))
   shape('M865 73 L950 49 L979 59 L982 87 L928 90 L878 104Z','#120e16')
   shape('M768 91 L821 87 L822 108 L768 117Z',steel)
   for(let i=0;i<5;i++)shape('M'+(873+18*i)+' '+(88-4*i)+' l13 -2 9 32 -15 2Z',brake?'#ff8147':'#8e191c')
   led('M769 122 L833 139 L945 145 Q982 145 982 121 L975 72 L954 57 L904 63',11)
   led('M850 118 L934 122 Q958 123 958 108 L955 85',7.2)
   shape('M837 61 L826 166',null,ink,5.1)
  }else if(cla){
   shape('M701 110 Q787 104 948 50 L1001 44 L990 113 L926 139 L771 128Z',grad(56,139,'#7d222b','#57111d','#280d16'))
   shape('M728 116 L854 99 L890 105 L798 126Z',steel)
   led('M708 111 Q827 99 951 58 Q982 48 985 66 L981 93 Q972 123 918 126 L842 122',8.7)
   led('M865 98 L951 74 Q963 76 950 97 L926 107 L873 110',6.3)
   for(let i=0;i<6;i++)shape('M'+(872+15*i)+' '+(129-i*.5)+' l12 -1 -4 10 -12 0Z',hot)
   shape('M877 60 L857 156',null,ink,4.6)
  }else if(id===0){
   shape('M683 86 L994 50 L1007 105 L886 113 L796 116 L741 106Z',grad(67,117,'#751c29','#861620','#380d17'))
   shape('M720 86 L837 75 L879 75 L864 105 L779 119Z',wine)
   // Four swept arrow feathers on the hatch and the long shoulder prism.
   for(let i=0;i<4;i++){
    const x=723+i*37,y=88-i*2.64
    shape('M'+x+' '+y+'l25 -2 11 9 -9 12 -22 1 8 -12Z',lit)
    shape('M'+(x+2)+' '+(y+1)+'l20 -1 8 8 -7 10 -7 1 5 -10Z',hot)
   }
   shape('M881 74 L997 54 L1004 111 L900 108 L884 97Z',grad(68,113,'#6e2029','#b12826','#50111c'))
   led('M703 89 L781 119 Q791 123 815 123 L892 122 L944 134 L988 149',6.4)
   shape('M878 123 L890 114 L958 116 L996 130 L1000 138 L949 123Z',steel)
   led('M902 105 L979 97 L996 78',8.1)
   shape('M878 61 L859 145',null,'#0c0911',5)
  }else if(m.series==='E82'){
   // Broad L-shaped early BMW lamp, white reverse window and two red
   // curved fibre bars. The inboard section terminates at the boot seam.
   shape('M721 69 L976 43 L1006 175 L862 189 L723 149Z',grad(46,182,'#95161d','#d22927','#651420','#9b111d'))
   shape('M740 79 L967 58 L984 89 L750 112Z',grad(61,108,'#ebe7de','#9ba6af','#d6dae1','#8b929a'))
   for(let j=0;j<14;j++)shape('M'+(752+j*16)+' '+(80-j*1.45)+'l4 22',null,'#5a5358',2.6)
   shape('M752 126 L973 98 L988 160 L849 178 L749 145Z',brake?'#ff5c23':'#9b111c')
   shape('M833 65 L968 57 L980 87 L841 101Z',brake?'#ff8852':'#b41221')
   led('M739 112 Q791 112 835 106 L975 93',8.6)
   led('M742 138 L833 135 Q890 132 975 117',10.6)
   led('M836 166 L954 152 Q977 149 984 137',10)
   shape('M821 57 L837 192',null,ink,5)
   shape('M823 65 L837 174',null,'#eee7df5e',1.4)
  }else if(id===1){
   // F20 LCI split housing. The outer optic bends up at the wheel arch.
   shape('M706 68 L846 54 Q897 20 971 39 L988 78 L983 138 L913 139 L803 138 L750 137Z',grad(23,138,'#6b161f','#bd362c','#8e1316','#4b0c12'))
   shape('M725 80 L836 67 L844 93 L735 96Z','#390c15')
   for(let i=0;i<4;i++)shape('M'+(744+i*23)+' '+(82-i*2)+'l14 -1 3 11 -14 1Z','#1b0a0ec2')
   shape('M869 56 Q901 33 962 48 L971 72 L880 68Z','#471016')
   shape('M859 72 L975 70 L991 114 L954 101 L854 102Z',brake?'#ff6f36':grad(68,105,'#8d2319','#db4026','#9c1719'))
   shape('M855 121 L936 117 L979 139 L917 138 L856 139Z','#2a0a10')
   shape('M857 126 L925 124 L949 136 L857 137Z',steel)
   for(let x=862;x<934;x+=9)shape('M'+x+' 126 l2 11',null,'#531e20',2.7)
   shape('M730 100 L964 90 L989 134 L935 111 L765 119Z',lit)
   led('M728 93 L849 91 L944 87 L964 78 L966 60',7.6)
   led('M736 113 L852 107 L938 106 Q963 107 989 127',8.8)
   led('M744 128 L844 118',5.8,.82)
   shape('M837 42 L855 153',null,ink,5.2)
  }else if(id===2){
   shape('M750 102 L863 88 Q911 75 958 50 L984 48 L999 110 L913 119 L764 131Z',grad(56,122,'#7a1523','#45111b','#992323'))
   shape('M775 107 L870 88 L976 66 L951 96 L795 126 L761 125Z','#8e1a22')
   shape('M758 129 L803 122 L827 126 L815 136 L770 138Z',steel)
   led('M757 114 Q811 110 862 99 L976 67 Q969 92 949 99 L883 110',9.4)
   shape('M766 107 L817 103 L835 111 L802 116Z',lit)
   shape('M872 118 L1003 119 L998 161 L869 147Z','#2b0c14')
   for(let i=0;i<7;i++){
    const x=872+i*18,y=126+i*1.2
    shape('M'+x+' '+y+'l13 1 7 13 -12 3Z',brake?'#ff774c':'#cb3d33')
   }
   shape('M889 49 L866 159',null,ink,5.2)
  }else if(id===3){
   // Compact outer hook and a short reverse strip on the G42 deck lid.
   shape('M756 89 L824 80 L906 43 L976 42 L1004 122 L960 156 L825 148 L762 120Z',grad(47,163,'#6e2229','#280e18','#881e20','#42101b'))
   shape('M851 79 L932 54 L969 67 L962 100 L904 115 L864 102Z','#170e19')
   shape('M766 94 L822 87 L825 108 L771 116Z',steel)
   for(let i=0;i<5;i++)shape('M'+(857+19*i)+' '+(103-5*i)+' l13 -2 6 25 -13 3Z',brake?'#ff8253':'#ad2126')
   led('M771 122 L835 138 L948 145 Q981 144 981 117 L975 72 L956 57 L917 63',10)
   led('M857 119 L931 127 L956 114',5.5)
   shape('M837 61 L826 166',null,ink,5.1)
  }else if(id===4){
   shape('M720 115 L885 80 L969 43 L999 73 L1002 140 L788 139Z',grad(61,151,'#591121','#9d1920','#500e19','#9e2322'))
   shape('M748 117 L896 79 L974 55 Q963 108 891 107 L834 124Z','#280d18')
   led('M738 116 L835 94 L960 58 Q981 54 974 79 Q965 105 908 107 L845 117',8.2)
   shape('M760 126 L848 118 L834 132 L774 134Z',steel)
   shape('M863 118 L1001 105 L1000 146 L873 138Z','#291019')
   for(let j=0;j<7;j++)shape('M'+(876+j*17)+' '+(122-j*.8)+'l12 -1 6 14 -13 1Z',brake?'#ff7c4b':'#e7372c')
   led('M854 141 L934 143 L987 151',4.5,.7)
   shape('M878 57 L854 162',null,ink,5)
  }else{
   // Three-door 8X: the entire light lifts with the clamshell hatch.
   shape('M729 101 L936 88 L987 80 L985 173 L794 148Z',grad(78,171,'#5f1115','#b42b1d','#8e1717','#491117'))
   shape('M788 121 L848 113 L961 104 L967 128 L922 126 L832 137Z','#561016')
   for(let j=0;j<6;j++){
    const x=797+j*29,y=120-j*1.5
    ellipse(x,y,11,5.5,brake?'#ff922f':'#481017','#992220',1.9)
    shape('M'+(x-9)+' '+(y+8)+'l18 -1 1 5 -19 1Z',brake?'#ff4326':'#b92c1f')
   }
   shape('M795 152 L974 144 L979 178 L931 175 L834 160Z',steel,'#471615',2.5)
   for(let x=824;x<=975;x+=12)shape('M'+x+' 150 l4 '+Math.floor((x-795)*.132),null,x>921?'#ac5b19':'#5c6168',4)
   shape('M923 148 L976 145 L979 179 L925 172Z','#f5a14482')
   led('M749 109 L778 150 Q784 158 803 161 L969 190 Q984 190 984 171 L980 102',7.8,.93)
   led('M766 110 Q850 105 969 91',5.3,.73)
   led('M801 142 L967 134',5.1,.72)
  }
  // Reflected sky stripe across the molded lens.
  shape('M651 66 Q767 117 1015 43 L1007 56 Q767 123 651 73Z','#fff0ea22')
  if(brake){g.globalCompositeOperation='lighter';shape(lens,'#f811092c')}
  g.restore()
 })
}
