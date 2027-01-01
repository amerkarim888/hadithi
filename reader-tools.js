/* Optional reading preferences. No changes to source text or grades. */
(function(){
'use strict';
var size=1;
try{var saved=Number(localStorage.getItem('hadithi-reader-size'));if(saved>=1&&saved<=4)size=saved;}catch(e){}
function apply(){document.documentElement.dataset.readerSize=String(size);}
apply();
function mount(){
 var box=document.querySelector('#view .matn-box');
 if(!box||box.querySelector('.reader-tools'))return;
 var tools=document.createElement('div');tools.className='reader-tools';tools.setAttribute('aria-label','أدوات القراءة');
 var label=document.createElement('span');label.textContent='حجم النص';tools.appendChild(label);
 function btn(text,aria,action){var b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',aria);b.addEventListener('click',action);tools.appendChild(b);}
 function change(n){size=Math.max(1,Math.min(4,n));apply();try{localStorage.setItem('hadithi-reader-size',String(size));}catch(e){}}
 btn('−','تصغير النص',function(){change(size-1);});btn('+','تكبير النص',function(){change(size+1);});btn('إعادة','إعادة الحجم الافتراضي',function(){change(1);});
 btn('طباعة','طباعة الحديث',function(){window.print();});
 box.insertBefore(tools,box.firstChild);
}
var view=document.getElementById('view');if(view){new MutationObserver(mount).observe(view,{childList:true,subtree:true});mount();}
})();
