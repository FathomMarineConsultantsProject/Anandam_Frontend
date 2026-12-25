import globe from '../../assets/creators/image 490 1.png';
import people from '../../assets/creators/image 495 1.png';
import leaves from '../../assets/creators/image 498.png';
import loop from '../../assets/creators/Pink-Loop-Editable.png';
import logo from '../../assets/anandum logo.png';
export const layouts = {welcome:'illustrated',collaboration:'bold',community:'warm',short:'minimal'};
export default function CreatorEmailTemplates({template,preview,sender='Anandüm member',support='Anandüm support'}) {
 const style=layouts[template?.key]||'minimal';
 return <article className={'cr-email cr-email-'+style}>
 {style==='bold'&&<div className="cr-email-hero" style={{backgroundImage:`url(${loop})`}}><h2>Hey, Creator !<br/>You’re Invited</h2><p>A little invitation to something bigger</p><img src={people} alt=""/></div>}
 <div className="cr-brand">Anandüm <img src={logo} alt=""/></div>
 <div className="cr-email-body">{style==='illustrated'&&<img className="cr-email-art" src={globe} alt=""/>}{style==='warm'&&<img className="cr-email-art" src={leaves} alt=""/>}{style==='minimal'&&<h3>Your Invitation to Join Anandüm.</h3>}
 <strong>{preview?.greeting||'Dear Creator,'}</strong>
 {(preview?.paragraphs||template?.paragraphs||[]).map((p,i)=><p key={i}>{p}</p>)}
 <strong>Here’s a quick overview of the next steps:</strong><p>1. <b>Accept Your Invitation:</b> Open the link below to get started with your creator account.</p><p>2. <b>Set Up Your Profile:</b> Add a short bio so the community can get to know you.</p>
 <div className="cr-email-action"><span>Join Anandüm</span></div><p>If you have any questions, contact {support}.</p><p>Best regards,<br/><b>{sender}</b></p><footer><b>Need Help?</b><p>This is an automated message — please do not reply directly to this email.</p></footer></div></article>;
}
