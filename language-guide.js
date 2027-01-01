/* Interface guide only. Original hadith texts and scholarly grades are never translated automatically. */
(function(){
'use strict';
var languages={
ar:{name:'العربية',dir:'rtl',title:'دليل حَديثي',intro:'اقرأ الحديث من مصدره، وتعرّف على سنده وأحكام العلماء المنقولة.',books:'تصفّح الكتب',check:'البحث عن حديث',narrators:'استكشف الرواة',learn:'تعلّم المصطلحات',notice:'النصوص الأصلية وأحكام العلماء تُعرض بالعربية. استخراج الأسانيد آلي وقد يخطئ؛ ارجع إلى المصادر وأهل العلم.',close:'إغلاق',choose:'لغة الدليل'},
en:{name:'English',dir:'ltr',title:'Hadithi guide',intro:'Explore hadith collections, their chains of narration, and recorded scholarly assessments.',books:'Browse collections',check:'Find a hadith',narrators:'Explore narrators',learn:'Learn terminology',notice:'Original texts and scholarly assessments are in Arabic. Chain extraction is automated and may contain errors. Consult the original sources and qualified scholars.',close:'Close',choose:'Guide language'},
fr:{name:'Français',dir:'ltr',title:'Guide Hadithi',intro:'Explorez les recueils de hadiths, leurs chaînes de transmission et les avis savants rapportés.',books:'Parcourir les recueils',check:'Rechercher un hadith',narrators:'Explorer les rapporteurs',learn:'Apprendre les termes',notice:'Les textes originaux et les avis sont en arabe. L’extraction des chaînes est automatique et peut comporter des erreurs. Consultez les sources et les spécialistes.',close:'Fermer',choose:'Langue du guide'},
es:{name:'Español',dir:'ltr',title:'Guía de Hadithi',intro:'Explora las colecciones de hadices, sus cadenas de transmisión y las valoraciones académicas registradas.',books:'Explorar colecciones',check:'Buscar un hadiz',narrators:'Explorar narradores',learn:'Aprender términos',notice:'Los textos originales y las valoraciones están en árabe. La extracción de cadenas es automática y puede contener errores. Consulta las fuentes y a especialistas.',close:'Cerrar',choose:'Idioma de la guía'},
tr:{name:'Türkçe',dir:'ltr',title:'Hadithi rehberi',intro:'Hadis koleksiyonlarını, rivayet zincirlerini ve aktarılan âlim değerlendirmelerini keşfedin.',books:'Koleksiyonlara göz at',check:'Hadis ara',narrators:'Ravileri keşfet',learn:'Terimleri öğren',notice:'Orijinal metinler ve değerlendirmeler Arapçadır. Zincir çıkarımı otomatiktir ve hata içerebilir. Kaynaklara ve uzmanlara başvurun.',close:'Kapat',choose:'Rehber dili'}
};
var button=document.createElement('button');button.type='button';button.className='language-guide-trigger';button.textContent='◎ Languages';button.setAttribute('aria-haspopup','dialog');
var nav=document.querySelector('.nav-in');if(!nav)return;nav.appendChild(button);
var dialog=document.createElement('dialog');dialog.className='language-guide';dialog.setAttribute('aria-labelledby','guide-title');
document.body.appendChild(dialog);
var current='ar';try{var saved=localStorage.getItem('hadithi-guide-language');if(languages[saved])current=saved;}catch(e){}
function render(){
 var l=languages[current];dialog.lang=current;dialog.dir=l.dir;dialog.replaceChildren();
 var label=document.createElement('label');label.textContent=l.choose+' ';var select=document.createElement('select');
 Object.keys(languages).forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=languages[k].name;o.selected=k===current;select.appendChild(o);});
 select.addEventListener('change',function(){current=select.value;try{localStorage.setItem('hadithi-guide-language',current);}catch(e){}render();dialog.querySelector('select').focus();});label.appendChild(select);dialog.appendChild(label);
 var h=document.createElement('h2');h.id='guide-title';h.textContent=l.title;dialog.appendChild(h);
 var p=document.createElement('p');p.textContent=l.intro;dialog.appendChild(p);
 var list=document.createElement('div');list.className='guide-links';
 ['books','check','narrators','learn'].forEach(function(route){var a=document.createElement('a');a.href='#'+route;a.textContent=l[route];a.addEventListener('click',function(){dialog.close();});list.appendChild(a);});dialog.appendChild(list);
 var note=document.createElement('p');note.className='guide-note';note.textContent=l.notice;dialog.appendChild(note);
 var close=document.createElement('button');close.type='button';close.textContent=l.close;close.addEventListener('click',function(){dialog.close();});dialog.appendChild(close);
}
button.addEventListener('click',function(){render();if(dialog.showModal)dialog.showModal();else{dialog.setAttribute('open','');}});
dialog.addEventListener('close',function(){button.focus();});
})();
