const fs = require('node:fs');

async function publicRepos() {
  const repos = [];
  for (let page = 1; ; page++) {
    const response = await fetch('https://api.github.com/users/AleamZ/repos?type=owner&per_page=100&page=' + page, {
      headers: { 'User-Agent': 'AleamZ-profile', Accept: 'application/vnd.github+json' }
    });
    if (!response.ok) throw Error('GitHub returned ' + response.status);
    const batch = await response.json();
    repos.push(...batch.filter(r => !r.private && r.owner.login === 'AleamZ'));
    if (batch.length < 100) break;
  }
  if (!repos.length) throw Error('No public repositories returned');
  return repos;
}

function render(repos, date) {
  const white='#f4f5ff', dim='#bcc4d7', lilac='#acafff', mint='#84e6cc', orange='#ffbc89';
  const counts = new Map();
  for (const repo of repos) {
    const key = repo.language || 'Unclassified';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const languages = [...counts].sort(([a,x],[b,y])=>y-x || a.localeCompare(b));
  const top = languages.slice(0,3);
  if (languages.length > 3) top.push(['Other', languages.slice(3).reduce((n,l)=>n+l[1],0)]);
  const total = repos.length, archived = repos.filter(r=>r.archived).length;
  const parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="420" viewBox="0 0 1100 420">','<title>Public repositories by status and primary language</title>'];
  function rect(x,y,w,h,c,r=0){parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`)}
  function text(x,y,t,size,c=white,weight=400,mono=false){
    const safe = String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    parts.push(`<text x="${x}" y="${y}" font-family="${mono?'Consolas,monospace':'Segoe UI,Arial,sans-serif'}" font-weight="${weight}" font-size="${size}" fill="${c}">${safe}</text>`);
  }
  rect(0,0,1100,420,'#10141d',24);
  text(44,51,'PUBLIC REPOSITORIES',21,white,500,true);
  rect(798,34,12,12,mint,6);
  text(826,47,'UPDATED  '+date,19,dim,400,true);
  [total,total-archived,archived].forEach((n,i)=>{
    const x=44+i*342;
    rect(x,80,326,107,'#1b2130',14);
    text(x+21,150,n,51,[white,mint,lilac][i],700);
    text(x+103,143,['Total','Non-archived','Archived'][i],25,white,500);
  });
  text(44,241,'PRIMARY LANGUAGE',21,white,500,true);
  text(826,241,'By repository count',21,dim);
  let x=44;
  top.forEach(([language,count],i)=>{
    const c=[lilac,mint,orange,'#929eb9'][i],w=1012*count/total;
    rect(x,266,Math.max(1,w-3),21,c,5); x+=w;
    const left=44+i*254;
    rect(left,326,13,13,c,4);
    text(left+24,341,language.length>16?language.slice(0,15)+'…':language,23,white,500);
    text(left+24,380,count+'  /  '+Number((count*100/total).toFixed(1))+'%',22,c,400,true);
  });
  return parts.join('\n')+'\n</svg>\n';
}

if (require.main === module) {
  publicRepos().then(repos=>fs.writeFileSync('dashboard.svg',render(repos,new Date().toISOString().slice(0,10))))
    .catch(error=>{console.error(error);process.exitCode=1});
}
module.exports = render;
