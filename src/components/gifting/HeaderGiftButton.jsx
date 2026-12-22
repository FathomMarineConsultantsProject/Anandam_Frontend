import {useState} from 'react';
import {Gift} from 'lucide-react';
import SendGift from './SendGift';
import '../../styles/gifting.css';
// Keep the existing token popover mounted while this dialog is open.
export default function HeaderGiftButton({onGiftSent}){const [open,setOpen]=useState(false);return <div className="gf-header-entry"><strong>Share a little care</strong><p>Share your tokens with family members or crewmates.</p><button className="gf-outline" onClick={()=>setOpen(true)}><Gift size={15}/> Gift tokens</button>{open&&<SendGift onClose={()=>setOpen(false)} onDone={onGiftSent}/>}</div>}
