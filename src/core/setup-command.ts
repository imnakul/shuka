/**
 * One line that does the whole setup: install, let Shuka in, copy the token, start without a window.
 * Running it again is safe and repairs what is missing. Node runs it, so the same line works in PowerShell,
 * Command Prompt and Terminal. It sits inside double quotes there, so it must never contain " $ ` % ! or a backslash.
 */
export function setupCommand(origin: string): string {
  const script = [
    `const {execSync}=require('child_process');`,
    `const run=c=>execSync(c,{stdio:'inherit'});`,
    `const works=c=>{try{execSync(c,{stdio:'ignore'});return true}catch{return false}};`,
    `const stop=m=>{console.log('Stopped. '+m);process.exit(1)};`,
    `const [major,minor]=process.versions.node.split('.').map(Number);`,
    `if(major<22||(major===22&&minor<13))stop('hari-runner needs Node.js 22.13 or newer. Get it from nodejs.org, then run this again.');`,
    `try{`,
    // Versions before 0.2 don't know connect. One that does is kept, also when it is a developer's own copy.
    `if(works('hari-runner connect'))console.log('1/4 hari-runner is already installed');`,
    `else{console.log('1/4 Installing hari-runner');run('npm install -g hari-runner@latest');`,
    `if(works('hari-runner connect')===false)stop('This needs hari-runner 0.2 or newer.')}`,
    `console.log('2/4 Letting Shuka in');run('hari-runner connect ${origin}');`,
    `try{run('hari-runner doctor')}catch{}`,
    `const token=execSync('hari-runner token').toString().trim();`,
    `const copy={win32:'clip',darwin:'pbcopy'}[process.platform]||'wl-copy || xclip -selection clipboard';`,
    `try{execSync(copy,{input:token,stdio:['pipe','ignore','ignore'],timeout:5000});console.log('3/4 Your token is copied. Paste it in the Shuka settings.')}`,
    `catch{console.log('3/4 Your token, to paste in the Shuka settings: '+token)}`,
    `console.log('4/4 Starting hari-runner');`,
    `if(works('hari-runner stop')===false)stop('hari-runner is open in another window. Close it, then run this again.');`,
    `run('hari-runner start --background');console.log('Done. You can close this window.')`,
    `}catch(e){stop('The step above did not work. '+(e.status===undefined?e.message:''))}`,
  ].join("");
  return `node -e "${script}"`;
}
