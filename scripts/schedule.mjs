const slots=[8,11,14,17,20];
const now=new Date();
const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kathmandu",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
const hour=Number(parts.find(p=>p.type==="hour").value);
const slot=slots.indexOf(hour)+1;
if(slot<1) throw new Error(`Current Kathmandu hour ${hour} is not a configured publishing slot.`);
console.log(`::set-output name=slot::${slot}`);
