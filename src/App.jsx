import React, { useMemo, useState } from 'react';
import {
  Bell, Search, Plus, Heart, MessageCircle, Send, Bookmark, MoreHorizontal,
  Home, Compass, Clapperboard, MessagesSquare, UserRound, Sparkles, Play,
  Video, Phone, X, Check, ArrowUpRight, SlidersHorizontal, Image as ImageIcon,
  Smile, Camera, ChevronRight, Flame, Users, Radio
} from 'lucide-react';

const people = [
  { name: 'Maya', age: 24, city: 'Tunis', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&h=240&fit=crop', online: true },
  { name: 'Youssef', age: 27, city: 'La Marsa', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&h=240&fit=crop', online: true },
  { name: 'Ines', age: 23, city: 'Sousse', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=240&h=240&fit=crop', online: false },
  { name: 'Adam', age: 26, city: 'Tunis', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&h=240&fit=crop', online: true }
];
const posts = [
  { id: 1, user: 'maya.m', name: 'Maya Mansour', avatar: people[0].avatar, place: 'Sidi Bou Said, Tunisia', time: '12 min ago', image: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=1200&auto=format&fit=crop', caption: 'A little sunshine, a little sea, and no plans today. ☀️', likes: '2.4k', comments: 84, tag: 'For you' },
  { id: 2, user: 'youssef.k', name: 'Youssef K.', avatar: people[1].avatar, place: 'La Marsa', time: '38 min ago', image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1200&auto=format&fit=crop', caption: 'Chasing the last light of the day.', likes: '986', comments: 32, tag: 'Following' },
  { id: 3, user: 'ines.b', name: 'Ines Ben Ali', avatar: people[2].avatar, place: 'Hammamet', time: '1 hr ago', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop', caption: 'Weekend state of mind 🌊', likes: '1.8k', comments: 61, tag: 'For you' }
];
const nav = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'reels', label: 'Reels', icon: Clapperboard },
  { id: 'messages', label: 'Messages', icon: MessagesSquare },
  { id: 'profile', label: 'Profile', icon: UserRound }
];

function Avatar({ src, size = 'md', online = false }) {
  return <span className={'avatar avatar-' + size}><img src={src} alt="" />{online && <i />}</span>;
}
function Brand() {
  return <div className="brand"><span className="brand-mark">T</span><span>TUNI<span>LOV</span></span></div>;
}
function App() {
  const [tab, setTab] = useState('home');
  const [liked, setLiked] = useState([]);
  const [following, setFollowing] = useState([]);
  const [saved, setSaved] = useState([]);
  const [filter, setFilter] = useState('For you');
  const [query, setQuery] = useState('');
  const [composer, setComposer] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const visiblePeople = useMemo(() => people.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || p.city.toLowerCase().includes(query.toLowerCase())), [query]);
  const toast = (msg) => { setNotice(msg); window.clearTimeout(window.__tunilovToast); window.__tunilovToast = window.setTimeout(() => setNotice(''), 2600); };
  const toggle = (arr, setter, id) => setter(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);

  const Sidebar = () => <aside className="sidebar">
    <div className="side-card welcome"><div className="eyebrow">YOUR SPACE</div><h3>Make room for<br/><em>new connections.</em></h3><p>Meet people who match your energy.</p><button className="gradient-btn" onClick={() => setTab('discover')}>Explore people <ArrowUpRight size={16}/></button></div>
    <div className="side-card"><div className="side-head"><span>People you may like</span><button className="text-btn" onClick={() => setTab('discover')}>See all</button></div>{people.slice(0,3).map(p => <div className="suggestion" key={p.name}><Avatar src={p.avatar} size="sm" online={p.online}/><div className="suggestion-info"><b>{p.name}</b><small>{p.city} · {p.age}</small></div><button className={'follow-mini ' + (following.includes(p.name) ? 'is-following' : '')} onClick={() => toggle(following,setFollowing,p.name)}>{following.includes(p.name) ? <Check size={15}/> : <Plus size={15}/>}</button></div>)}</div>
    <div className="side-card trend-card"><div className="side-head"><span>Trending now</span><Flame size={17}/></div><div className="trend"><b>#TunisiaByNight</b><small>1.2k posts</small></div><div className="trend"><b>#NewConnections</b><small>842 posts</small></div><div className="trend"><b>#WeekendMood</b><small>619 posts</small></div></div>
    <div className="side-foot">About · Guidelines · Privacy · Terms<br/>© 2026 TUNILOV</div>
  </aside>;

  const Header = () => <header className="topbar"><Brand/><label className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, places, interests..."/></label><div className="top-actions"><button className="icon-btn" onClick={() => toast('You are all caught up!')} aria-label="Notifications"><Bell size={19}/><i className="notify-dot"/></button><button className="profile-chip" onClick={() => setTab('profile')}><Avatar src={people[3].avatar} size="xs"/><span>Adam</span></button></div></header>;

  const Stories = () => <section className="stories"><div className="story add-story" onClick={() => setComposer(true)}><span className="story-ring add-ring"><Plus size={20}/></span><small>Your story</small></div>{people.map(p=><button className="story" key={p.name} onClick={()=>setSelectedPerson(p)}><span className="story-ring"><img src={p.avatar} alt=""/></span><small>{p.name}</small></button>)}</section>;

  const Post = ({ post }) => <article className="post-card"><div className="post-head"><div className="post-author"><Avatar src={post.avatar}/><div><b>{post.name}</b><small>{post.place} · {post.time}</small></div></div><button className="icon-btn subtle" onClick={() => toast('Post options are part of the next build.')}><MoreHorizontal size={21}/></button></div><div className="post-image"><img src={post.image} alt="Post by"/><span className="image-label"><Sparkles size={13}/> COMMUNITY</span></div><div className="post-actions"><div><button className={liked.includes(post.id) ? 'active-like' : ''} onClick={() => toggle(liked,setLiked,post.id)}><Heart size={21} fill={liked.includes(post.id) ? 'currentColor' : 'none'}/></button><button onClick={() => toast('Comments are coming with account sync.')}><MessageCircle size={21}/></button><button onClick={() => toast('Share link will be available after publishing is connected.')}><Send size={20}/></button></div><button className={saved.includes(post.id) ? 'saved' : ''} onClick={() => toggle(saved,setSaved,post.id)}><Bookmark size={20} fill={saved.includes(post.id) ? 'currentColor' : 'none'}/></button></div><div className="post-copy"><b>{liked.includes(post.id) ? 'You and ' : ''}{post.likes} likes</b><p><strong>{post.user}</strong> {post.caption}</p><button className="comment-link" onClick={() => toast('Comments are coming with account sync.')}>View all {post.comments} comments</button></div></article>;

  const HomeView = () => <><div className="page-heading"><div><div className="eyebrow">TUESDAY, DECEMBER 29</div><h1>Your daily <em>dose of people.</em></h1><p>Little moments make meaningful connections.</p></div><button className="gradient-btn create-btn" onClick={() => setComposer(true)}><Plus size={17}/> Create post</button></div><Stories/><div className="feed-tabs"><div>{['For you','Following'].map(f=><button key={f} className={filter===f?'selected':''} onClick={()=>setFilter(f)}>{f}</button>)}</div><button className="filter-btn" onClick={()=>toast('Feed filters are coming soon.')}><SlidersHorizontal size={16}/> Filters</button></div>{posts.filter(p=>filter==='For you'||p.tag==='Following').map(p=><Post key={p.id} post={p}/>)}</>;

  const DiscoverView = () => <><div className="page-heading"><div><div className="eyebrow">FIND YOUR PEOPLE</div><h1>Good energy <em>finds you.</em></h1><p>Discover people and communities that feel like you.</p></div><button className="outline-btn" onClick={()=>toast('More filters are coming soon.')}><SlidersHorizontal size={16}/> Filters</button></div><div className="discover-grid">{visiblePeople.map((p,i)=><div className="person-card" key={p.name}><div className="person-cover" style={{backgroundImage:'linear-gradient(180deg,transparent,#14111f),url(' + p.avatar + ')'}}><span className="online-pill">{p.online?'● Online':'Recently active'}</span><button className="heart-float" onClick={()=>toggle(saved,setSaved,p.name)}><Heart size={18} fill={saved.includes(p.name)?'currentColor':'none'}/></button></div><div className="person-info"><div><h3>{p.name}, {p.age}</h3><p>{p.city} · Here to meet people</p></div><button className="round-arrow" onClick={()=>setSelectedPerson(p)}><ArrowUpRight size={18}/></button></div><button className={'connect-btn ' + (following.includes(p.name)?'connected':'')} onClick={()=>{toggle(following,setFollowing,p.name);toast(following.includes(p.name)?'Connection removed':'Connection request sent (preview)')}}>{following.includes(p.name)?'Following':'Connect'}</button></div>)}</div></>;

  const ReelsView = () => <><div className="page-heading"><div><div className="eyebrow">A LITTLE INSPIRATION</div><h1>Moments in <em>motion.</em></h1><p>Short videos from your community.</p></div></div><div className="reels-grid">{['https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=700','https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=700','https://images.unsplash.com/photo-1533105079780-92b9be482077?w=700'].map((img,i)=><button className="reel-tile" key={img} style={{backgroundImage:'linear-gradient(180deg,transparent,rgba(0,0,0,.65)),url(' + img + ')'}} onClick={()=>toast('Video playback and uploads are being built next.')}><span className="play-badge"><Play size={19} fill="currentColor"/></span><span className="reel-caption">@community_{i+1}<small>{['12.4k','8.2k','6.9k'][i]} views</small></span></button>)}</div></>;

  const MessagesView = () => <><div className="page-heading"><div><div className="eyebrow">STAY IN THE LOOP</div><h1>Your <em>conversations.</em></h1><p>Good connections start with hello.</p></div><button className="gradient-btn" onClick={()=>setTab('discover')}><Plus size={17}/> New chat</button></div><div className="inbox-card">{people.map((p,i)=><button className="chat-row" key={p.name} onClick={()=>setSelectedPerson(p)}><Avatar src={p.avatar} online={p.online}/><span className="chat-details"><b>{p.name}</b><small>{['Hey! How is your week going?','That sunset was unreal 😍','We should explore Sidi Bou Said!','Voice message'][i]}</small></span><span className="chat-meta"><small>{['2m','18m','1h','Yesterday'][i]}</small>{i===0&&<i className="unread"/>}</span></button>)}</div><div className="call-note"><Video size={19}/><span><b>Audio & video calls</b><small>Calling will be enabled when live services are connected.</small></span><ChevronRight size={18}/></div></>;

  const ProfileView = () => <><div className="page-heading"><div><div className="eyebrow">YOUR TUNILOV IDENTITY</div><h1>Your space, <em>your story.</em></h1></div><button className="outline-btn" onClick={()=>toast('Profile editing will be enabled with account setup.')} >Edit profile</button></div><div className="profile-panel"><Avatar src={people[3].avatar} size="xxl"/><div className="profile-main"><h2>Adam Haj Khlil</h2><p>@adam · Tunis, Tunisia</p><p>Here to meet good people, discover new places and share little moments.</p><div className="profile-stats"><span><b>0</b><small>Posts</small></span><span><b>128</b><small>Followers</small></span><span><b>96</b><small>Following</small></span></div></div></div><div className="profile-tabs"><button className="selected">Posts</button><button onClick={()=>toast('Saved posts will sync after sign-in.')}>Saved</button><button onClick={()=>toast('Tagged posts are coming soon.')}>Tagged</button></div><div className="empty-profile"><ImageIcon size={27}/><b>Your story starts here</b><p>Share a moment with the TUNILOV community.</p><button className="gradient-btn" onClick={()=>setComposer(true)}><Plus size={16}/> Create your first post</button></div></>;

  const views = { home: <HomeView/>, discover: <DiscoverView/>, reels: <ReelsView/>, messages: <MessagesView/>, profile: <ProfileView/> };

  return <div className="app-shell"><Header/><div className="app-layout"><nav className="left-nav"><div className="nav-label">MENU</div>{nav.map(n=><button key={n.id} className={'nav-item ' + (tab===n.id?'active':'')} onClick={()=>setTab(n.id)}><n.icon size={20}/><span>{n.label}</span>{n.id==='messages'&&<i className="nav-unread"/>}</button>)}<div className="nav-spacer"/><div className="nav-promo"><Sparkles size={18}/><b>More than a feed.</b><p>Find your people, one moment at a time.</p></div><button className="nav-user" onClick={()=>setTab('profile')}><Avatar src={people[3].avatar} size="sm"/><span><b>Adam</b><small>@adam</small></span><MoreHorizontal size={18}/></button></nav><main className="main-content">{views[tab]}</main><Sidebar/></div><nav className="mobile-nav">{nav.map(n=><button key={n.id} className={tab===n.id?'active':''} onClick={()=>setTab(n.id)}><n.icon size={21}/><small>{n.label}</small></button>)}</nav>
    {composer&&<div className="modal-backdrop" onClick={()=>setComposer(false)}><div className="composer modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Create a post</h2><button className="icon-btn" onClick={()=>setComposer(false)}><X size={20}/></button></div><div className="composer-user"><Avatar src={people[3].avatar}/><div><b>Adam Haj Khlil</b><small>Sharing with everyone</small></div></div><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="What's happening in your world?"/><div className="composer-tools"><button onClick={()=>toast('Photo uploads will be enabled after storage setup.')}><ImageIcon size={19}/> Photo</button><button onClick={()=>toast('Video uploads will be enabled after storage setup.')}><Video size={19}/> Video</button><button onClick={()=>toast('Emoji picker coming soon.')}><Smile size={19}/> Feeling</button></div><button className="gradient-btn publish-btn" disabled={!draft.trim()} onClick={()=>{setComposer(false);setDraft('');toast('Post composer preview saved locally. Publishing needs account services.')}}>Preview post <ArrowUpRight size={16}/></button></div></div>}
    {selectedPerson&&<div className="modal-backdrop" onClick={()=>setSelectedPerson(null)}><div className="person-modal modal" onClick={e=>e.stopPropagation()}><button className="icon-btn close-modal" onClick={()=>setSelectedPerson(null)}><X size={20}/></button><Avatar src={selectedPerson.avatar} size="xxl"/><h2>{selectedPerson.name}, {selectedPerson.age}</h2><p>{selectedPerson.city} · {selectedPerson.online?'Online now':'Recently active'}</p><div className="modal-actions"><button className="gradient-btn" onClick={()=>{setSelectedPerson(null);setTab('messages');toast('Messaging preview — sign-in and chat delivery are not connected yet.')}}><MessageCircle size={17}/> Say hello</button><button className="outline-btn" onClick={()=>toggle(following,setFollowing,selectedPerson.name)}><Heart size={17}/> Connect</button></div></div></div>}
    {notice&&<div className="toast"><Check size={16}/>{notice}</div>}
    <div className="preview-tag"><span/> Preview build · sample content</div>
  </div>;
}

export default App;
