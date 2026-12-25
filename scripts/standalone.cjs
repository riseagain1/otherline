// Builds an offline edition without the trailer. No npm install.
const fs = require('node:fs');
const path = require('node:path');
const fromWeb = file => fs.readFileSync(path.join(__dirname, '..', 'web', file));
let html = fromWeb('index.html').toString()
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+fromWeb('style.css')+'</style>')
 .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>{
    let source = fromWeb(name).toString().replace('const showFilm=true;', 'const showFilm=false;');
    source = source.replace(/'(ring|door|booth)\.mp3'/g,(_,fx)=>"'data:audio/mpeg;base64,"+fromWeb(fx+'.mp3').toString('base64')+"'");
    return '<script>\n'+source+'\n</script>\n';
 });
if (html.includes('<script src=') || html.includes("const showFilm=true;") || (html.match(/data:audio\/mpeg/g)||[]).length!==3) throw Error('Incomplete offline build');
// Preserve the original download URL for players with old links.
const archive = path.join(__dirname,'..','classic');
fs.mkdirSync(archive,{recursive:true});
fs.writeFileSync(path.join(archive,'OTHERLINE.html'),html);
fs.writeFileSync(path.join(__dirname,'..','OTHERLINE.html'),html);
