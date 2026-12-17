import { useSearchParams, Link } from 'react-router-dom';
import AdminPlatformLegacy from './AdminPlatformLegacy';
import SuperOverview from '../components/admin/SuperOverview';
import SuperDirectory from '../components/admin/SuperDirectory';
import SuperProgrammes from '../components/admin/SuperProgrammes';
import SuperFleetCare from '../components/admin/SuperFleetCare';
import '../styles/super-admin.css';
import '../styles/super-admin-phase2.css';
const tabs = [['overview','Overview'],['invoices','Token Billing'],['users','People'],['resorts','Resorts & Ashrams'],['programmes','Programme Studio'],['invitations','Invitations'],['companies','Fleet Care'],['bookings','Bookings']];
export default function AdminPlatformPage(){
 const [params,setParams] = useSearchParams(); const view=params.get('view') || 'overview';
 if(['practitioners','payments','earnings','payouts','audit','settings','bookings'].includes(view)) return <AdminPlatformLegacy/>;
 return <main className="sa-page"><header className="sa-heading"><h1>Super Admin Dashboard</h1><p>Manage and monitor the Anandam ecosystem in one place.</p></header><nav className="sa-tabs" aria-label="Super Admin sections">{tabs.map(([key,label])=><button key={key} aria-current={view===key?'page':undefined} onClick={()=>setParams({view:key})}>{label}</button>)}</nav>{view==='overview'?<SuperOverview/>: ['users','resorts'].includes(view)?<SuperDirectory key={view} kind={view}/>:view==='programmes'?<SuperProgrammes/>:view==='companies'?<SuperFleetCare/>:<section className="sa-card">This section is outside Phase 1. <Link to="?view=overview">Back to Overview</Link></section>}<details className="sa-legacy"><summary>Existing administration tools</summary>{['practitioners','payments','earnings','payouts','audit','settings'].map(k=><Link key={k} to={`?view=${k}`}>{k}</Link>)}</details></main>
}
