import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const load = async (path, replacements=[]) => {
  let text=await readFile(new URL(path,import.meta.url),"utf8");
  for(const [a,b] of replacements) text=text.replace(a,b);
  return import("data:text/javascript;base64,"+Buffer.from(text).toString("base64"));
};
const contract=await load("../src/utils/creatorSignupContract.js");
const token="1234567890abcdefghijklmnopqrstuv";
const valid=contract.creatorSignupIntent("?ref="+token+"&as=creator");
const base={fullName:"Example Creator",email:"creator@example.com",password:"example-password"};
const calls=[];
const storage=new Map();
globalThis.localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)};
globalThis.__signupMock=async(path,options)=>{
  const body=JSON.parse(options.body);
  calls.push({path,...options,body});
  if(path==="/auth/register")return {status:"otp_required",challengeId:"challenge-1"};
  return {status:"success",accessToken:"mock",refreshToken:"mock-refresh",user:{id:"test",role:"PRACTITIONER"},practitionerOnboarding:{completed:false}};
};
const auth=await load("../src/api/authApi.js",[
  ['import { apiRequest } from "./client";','const apiRequest=globalThis.__signupMock;'],
  [/import\s*\{\s*saveAuthSession,[\s\S]*?\}\s*from "\.\.\/utils\/storage";/,'const saveAuthSession=()=>{}; const clearAuthSession=()=>{}; const getStoredRefreshToken=()=>null; const getStoredToken=()=>"mock";'],
]);

test("exact backend invitation URL selects creator, token decoded",()=>{
  assert.deepEqual(valid,{selected:true,fromInvitation:true,token});
  assert.equal(contract.creatorSignupIntent("?ref=abc%5F-&as=creator").token,"abc_-");
  assert.equal(contract.creatorSignupProblem(valid),"");
});
test("normal and ordinary referral signup are not selected as creator",()=>{
  for(const search of ["","?role=PRACTITIONER","?role=USER","?role=RESORT_OWNER","?ref=normal-invite"]) {
    const intent=contract.creatorSignupIntent(search);
    assert.equal(intent.selected,false);
    assert.equal(intent.token,"");
  }
});
test("missing, malformed and ambiguous creator references cannot submit",()=>{
  for(const search of ["?as=creator","?role=CREATOR","?as=creator&ref=abc%20def","?as=creator&ref=abc&ref=def","?as=creator&ref="+"x".repeat(81)]){
    const intent=contract.creatorSignupIntent(search);
    assert.equal(intent.selected,true);
    assert.throws(()=>contract.creatorSignupPayload(base,intent));
  }
});
test("registration sends PRACTITIONER and ref; never role CREATOR or isCreator override",()=>{
  assert.deepEqual(contract.creatorSignupPayload(base,valid),{...base,accountType:"PRACTITIONER",ref:token});
});
test("OTP sends the original reference and never includes it for unrelated signups",()=>{
  assert.deepEqual(contract.signupVerificationPayload({challengeId:"a",creatorRef:token},"123456"),{challengeId:"a",code:"123456",ref:token});
  assert.deepEqual(contract.signupVerificationPayload({challengeId:"b"},"123456"),{challengeId:"b",code:"123456"});
});
test("auth client sends reference through both actual registration functions",async()=>{
  calls.length=0;
  const reply=await auth.registerUser(contract.creatorSignupPayload(base,valid));
  assert.equal(auth.needsCode(reply),true);
  const result=await auth.verifyRegistrationCode(contract.signupVerificationPayload({...reply,creatorRef:token},"123456"));
  assert.equal(result.user.role,"PRACTITIONER");
  assert.deepEqual(calls.map(x=>[x.path,x.body]),[
    ["/auth/register",{...base,accountType:"PRACTITIONER",ref:token}],
    ["/auth/register/verify",{challengeId:"challenge-1",code:"123456",ref:token}]
  ]);
  assert.ok(calls.every(x=>x.skipAuth&&x.skipAuthRefresh));
});
test("legacy OTP and login request bodies unchanged",async()=>{
  calls.length=0;
  await auth.verifyRegistrationCode({challengeId:"ordinary",code:"654321"});
  await auth.verifyLoginCode({challengeId:"login",code:"123456"});
  assert.deepEqual(calls.map(x=>[x.path,x.body]),[
    ["/auth/register/verify",{challengeId:"ordinary",code:"654321"}],
    ["/auth/login/verify",{challengeId:"login",code:"123456"}]
  ]);
});
test("signup source keeps creator token attached to challenge and old route branches",async()=>{
  const page=await readFile(new URL("../src/pages/SignupPage.jsx",import.meta.url),"utf8");
  assert.ok(page.includes("creatorRef: payload.ref"));
  assert.ok(page.includes("signupVerificationPayload(challenge, code)"));
  assert.ok(page.includes('"/practitioner/onboarding?creator=expected"'));
  assert.ok(page.includes('"/resort/onboarding"'));
  assert.ok(page.includes("safeNextPath"));
});
