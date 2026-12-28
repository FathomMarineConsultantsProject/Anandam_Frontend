import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getStoredToken } from "../../utils/storage";
import { getStoredAuthUser } from "../../api/authApi";
import { getMyCreator, isNotCreator } from "../../api/creatorOnboardingApi";
import { readCreatorState } from "../../utils/creatorProfileModel";
import CreatorOnboardingPage from "../../pages/CreatorOnboardingPage";
import "../../styles/creator-onboarding.css";

// The server is the authority: a creator is a PRACTITIONER with creator access.
// Never trust the signup choice, URL, or local flag as proof of creator access.
export default function CreatorAwarePractitionerPage({fallback,mode="onboarding"}) {
  const location=useLocation();
  const navigate=useNavigate();
  const expectedCreator=new URLSearchParams(location.search).get("creator")==="expected";
  const user=getStoredAuthUser();
  const isPractitioner=user?.role==="PRACTITIONER";
  const accountId=user?.id??user?.email??null;
  const token=getStoredToken();
  const [result,setResult]=useState({status:"loading",accountId:null});
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!isPractitioner||!token)return;
    let live=true;
    setResult({status:"loading",accountId});
    getMyCreator().then(reply=>{
      const initial=readCreatorState(reply);
      if(live)setResult({status:"creator",initial,accountId});
    }).catch(error=>{
      if(live)setResult(isNotCreator(error)?{status:"ordinary",accountId}:{status:"error",error,accountId});
    });
    return()=>{live=false;};
  },[isPractitioner,accountId,token,retry]);
  if(!isPractitioner)return fallback;
  if(!token)return null;
  if(result.accountId!==accountId||result.status==="loading")return <div className="co-page co-status"><div className="co-card" role="status">Opening your profile…</div></div>;
  if(result.status==="ordinary"){
    if(expectedCreator)return <div className="co-page co-status"><div className="co-card"><h1>Creator access not assigned</h1><p role="alert">Your account has been created, but the server has not enabled creator access. Contact Anandüm support before creating a profile.</p><button className="co-button" type="button" onClick={()=>setRetry(x=>x+1)}>Check again</button> <button className="co-button co-button--secondary" type="button" onClick={()=>navigate("/dashboard",{replace:true})}>Dashboard</button></div></div>;
    return fallback;
  }
  if(result.status==="error")return <div className="co-page co-status"><div className="co-card"><h1>Unable to open your profile</h1><p role="alert">{result.error?.message||"Could not check your account type. Try again."}</p><button className="co-button" type="button" onClick={()=>setRetry(x=>x+1)}>Retry</button></div></div>;
  return <CreatorOnboardingPage key={accountId||"creator"} initial={result.initial} mode={mode}/>;
}
