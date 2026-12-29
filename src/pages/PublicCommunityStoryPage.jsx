import { useParams, Link } from "react-router-dom";
import { community } from "../api/communityApi";
import { unwrapStory } from "../utils/communityModel";
import { useCommunityQuery } from "../components/community/useCommunity";
import { Loading, Problem } from "../components/community/CommunityCommon";
import { StoryArticle } from "./CommunityStoryPage";
export default function PublicCommunityStoryPage(){
  const {shareToken}=useParams();
  const query=useCommunityQuery("shared:"+shareToken,()=>community.sharedStory(shareToken),Boolean(shareToken));
  const story=unwrapStory(query.data);
  return <main className="cm-root cm-reader cm-public-reader">
    <header className="cm-public-header"><Link to="/">Anandüm</Link><Link to="/login">Sign in</Link></header>
    {query.loading?<Loading text="Loading shared story…"/>:query.error?<Problem message={query.error} retry={query.reload}/>:story?.audience==="EVERYONE"?<StoryArticle key={shareToken} story={story} publicView/>:<Problem message="This story is unavailable or no longer public."/>}
  </main>;
}
