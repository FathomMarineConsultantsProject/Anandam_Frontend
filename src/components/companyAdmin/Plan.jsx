import { Check } from 'lucide-react';
import { companyAdmin } from '../../api/companyAdminApi';
import { useRemote, State, Badge, date, fmt } from './Common';
const human = value => typeof value === 'string' ? value.toLowerCase().replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()) : '—';
const display = value => typeof value === 'boolean' ? (value ? 'Included' : 'Not included') : fmt(value);
export default function CompanyPlan(){
  const state=useRemote(()=>companyAdmin.plan(),'company-plan');
  const {company={},plan={},coverage={},inclusions}=state.data||{};
  const fields=[['Company Joining Date',date(company.joinedAt)],['Activation Date',date(company.activatedAt)],['Purchased Coverage',coverage.vessels!=null&&coverage.berths!=null?`${fmt(coverage.vessels)} vessels - ${fmt(coverage.berths)} berths`:'—'],['Crew Eligibility',display(coverage.crewEligibility)],['Family Access',display(coverage.familyAccess)],['Registered Address',fmt(company.registeredAddress)],['Country',fmt(company.country)]];
  return <section className="ca2-plan"><State state={state}><div className="ca2-plan-title"><small>Purchased plan</small><div><strong>{plan.name||human(plan.plan)}</strong><Badge tone={plan.status==='ACTIVE'?'green':plan.status==='SUSPENDED'?'red':'neutral'}>{human(plan.status)}</Badge></div></div><div className="ca2-plan-grid">{fields.map(([label,value],i)=><div key={label} className={i===0?'ca2-wide':''}><h3>{label}</h3><p>{value}</p></div>)}</div><section className="ca2-benefits"><h2>Plan inclusions and benefits</h2>{Array.isArray(inclusions)?inclusions.filter(x=>x.included===true).map((x,i)=><div key={i}><Check size={15}/><span>{x.label}</span></div>):<p>Plan inclusions are not available.</p>}{Array.isArray(inclusions)&&!inclusions.some(x=>x.included===true)&&<p>No included benefits returned.</p>}</section></State></section>;
}
