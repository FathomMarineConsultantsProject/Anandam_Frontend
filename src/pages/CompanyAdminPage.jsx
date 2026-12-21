import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { getStoredAuthUser } from '../api/authApi';
import { companyAdmin, previewCompanyId } from '../api/companyAdminApi';
import { CompanyOverview, CompanyReports } from '../components/companyAdmin/Wellbeing';
import CompanyUsers from '../components/companyAdmin/Users';
import CompanyTokens from '../components/companyAdmin/Tokens';
import CompanyInvites from '../components/companyAdmin/Invites';
import CompanyPlan from '../components/companyAdmin/Plan';
import '../styles/company-admin.css';
import '../styles/company-admin-phase2.css';

const TABS=[['overview','Overview'],['users','Users'],['reports','Reports'],['tokens','Token Management'],['invite','Invite'],['plan','Company Plan']];
export default function CompanyAdminPage(){
  const [params,setParams]=useSearchParams();const requested=params.get('view');const view=TABS.some(([key])=>key===requested)?requested:'overview';const [notice,setNotice]=useState(''),[error,setError]=useState(''),[copying,setCopying]=useState(false);
  const preview = previewCompanyId();
  if(getStoredAuthUser()?.role!=='COMPANY_ADMIN' && !preview)return <Navigate to="/dashboard" replace/>;
  async function copy(){setCopying(true);setNotice('');setError('');try{const data=await companyAdmin.inviteLink();const link=typeof data==='string'?data:data?.inviteLink??data?.link;if(!link)throw new Error('No company invite link returned.');const url=new URL(link,window.location.origin);if(!['https:','http:'].includes(url.protocol))throw new Error('Invalid company invite link.');await navigator.clipboard.writeText(url.href);setNotice('Invite link copied.');}catch(e){setError(e.message||'Could not copy invite link.');}finally{setCopying(false);}}
  return <main className="ca-page"><header className="ca-heading"><h1>Admin Dashboard</h1><p>Monitor your crew's health and wellbeing in one place.</p></header>{preview&&<div className="ca2-preview"><strong>Super Admin preview — read only</strong><a href="/admin/platform?view=companies">Back to Fleet Care</a></div>}<div className="ca-nav-row"><nav className="ca-tabs" aria-label="Company Admin sections">{TABS.map(([key,label])=><button key={key} aria-current={view===key?'page':undefined} onClick={()=>{setParams({view:key,...(preview?{companyId:preview}:{})});setNotice('');setError('');}}>{label}</button>)}</nav>{view==='overview'&&<button className="ca-primary" disabled={copying} onClick={copy}><Copy size={15}/> {copying?'Copying…':'Copy invite link'}</button>}</div>{notice&&<div className="ca-success" role="status">{notice}</div>}{error&&<div className="ca-error" role="alert">{error}</div>}<div key={preview||'own'}>{view==='overview'?<CompanyOverview/>:view==='users'?<CompanyUsers/>:view==='reports'?<CompanyReports/>:view==='tokens'?<CompanyTokens/>:view==='invite'?<CompanyInvites readOnly={Boolean(preview)}/>:<CompanyPlan/>}</div></main>
}
