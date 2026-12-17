import { useSearchParams, Link } from 'react-router-dom';
import AdminPlatformLegacy from './AdminPlatformLegacy';
import SuperOverview from '../components/admin/SuperOverview';
import SuperDirectory from '../components/admin/SuperDirectory';
import SuperProgrammes from '../components/admin/SuperProgrammes';
import SuperFleetCare from '../components/admin/SuperFleetCare';
import {SuperInvitations,SuperBookings,SuperTokenBilling} from '../components/admin/SuperFinalPages';
import '../styles/super-admin.css';
import '../styles/super-admin-phase2.css';
import '../styles/super-admin-final.css';
import '../styles/super-admin-unified.css';
const tabs = [['overview','Overview'],['invoices','Token Billing'],['users','People'],['resorts','Resorts & Ashrams'],['programmes','Programme Studio'],['invitations','Invitations'],['companies','Fleet Care'],['bookings','Bookings'],['practitioners','Practitioners'],['payments','Payments'],['earnings','Earnings'],['payouts','Payouts'],['audit','Audit Log'],['settings','Fees & Rules']];
const legacyViews = ['practitioners','payments','earnings','payouts','audit','settings'];
export default function AdminPlatformPage(){
 const [params,setParams] = useSearchParams(); const view=params.get('view') || 'overview';

 return <main className="sa-page"><header className="sa-heading"><h1>Super Admin Dashboard</h1><p>Manage and monitor the Anandam ecosystem in one place.</p></header><nav className="sa-tabs" aria-label="Super Admin sections">{tabs.map(([key,label])=><button key={key} aria-current={view===key?'page':undefined} onClick={()=>setParams({view:key})}>{label}</button>)}</nav>{legacyViews.includes(view)?<AdminPlatformLegacy key={view}/>:view==='overview'?<SuperOverview/>: ['users','resorts'].includes(view)?<SuperDirectory key={view} kind={view}/>:view==='programmes'?<SuperProgrammes/>:view==='companies'?<SuperFleetCare/>:view==='invitations'?<SuperInvitations/>:view==='bookings'?<SuperBookings/>:view==='invoices'?<SuperTokenBilling/>:<section className="sa-card">Unknown dashboard section. <Link to="?view=overview">Back to Overview</Link></section>}</main>
}
