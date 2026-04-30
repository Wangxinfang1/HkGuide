import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  Bookmark,
  Bot,
  Building2,
  Check,
  Compass,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  Search,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Ticket,
  Train,
  Utensils,
  WalletCards,
  X,
} from "lucide-react";
import { areas, places } from "./data/places";
import {
  buildAssistantReply,
  categoryLabel,
  interestLabel,
  recommendPlaces,
  scorePlace,
  summarizeReviews,
} from "./lib/recommendation";
import {
  defaultProfile,
  loadBuddyPosts,
  loadProfile,
  loadSavedPlaces,
  saveBuddyPosts,
  saveProfile,
  saveSavedPlaces,
} from "./lib/storage";
import type { BuddyPost, BudgetLevel, Category, Interest, Place, UserProfile } from "./types";

type CategoryFilter = Category | "all";
type SortMode = "match" | "heat" | "rating" | "cost";

interface ChatMessage {
  role: "assistant" | "user";
  content: string;
}

const categoryOptions: Array<{ value: CategoryFilter; label: string; icon: JSX.Element }> = [
  { value: "all", label: "全部", icon: <Compass size={18} /> },
  { value: "attraction", label: "景点", icon: <MapPin size={18} /> },
  { value: "food", label: "美食", icon: <Utensils size={18} /> },
  { value: "shopping", label: "购物", icon: <ShoppingBag size={18} /> },
  { value: "service", label: "服务", icon: <WalletCards size={18} /> },
];

const interestOptions: Interest[] = [
  "cheap",
  "discount",
  "local",
  "photo",
  "quiet",
  "social",
  "parents",
  "rainy",
  "study",
  "hiking",
];

const quickPrompts = [
  "HKU 附近 80 港币以内晚饭",
  "雨天半日行程，适合拍照",
  "爸妈来港一日游怎么排",
  "开学周买宿舍用品和办事",
];

const budgetOptions: BudgetLevel[] = ["$", "$$", "$$$"];

function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [area, setArea] = useState("all");
  const [budget, setBudget] = useState<BudgetLevel | "all">("all");
  const [sortMode, setSortMode] = useState<SortMode>("match");
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [savedPlaces, setSavedPlaces] = useState<string[]>(() => loadSavedPlaces());
  const [buddyPosts, setBuddyPosts] = useState<BuddyPost[]>(() => loadBuddyPosts());
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "你好，我是 HKGuide 助手。告诉我预算、区域、天气或同行人，我会用学生视角帮你选地点和路线。",
    },
  ]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveSavedPlaces(savedPlaces);
  }, [savedPlaces]);

  useEffect(() => {
    saveBuddyPosts(buddyPosts);
  }, [buddyPosts]);

  const scoredPlaces = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return places
      .filter((place) => category === "all" || place.category === category)
      .filter((place) => area === "all" || place.area === area)
      .filter((place) => budget === "all" || place.budget === budget)
      .filter((place) => {
        if (!normalized) return true;
        const searchableText = [
          place.name,
          place.englishName,
          place.area,
          place.mtr,
          place.description,
          place.scenes.join(" "),
          place.tags.map(interestLabel).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        return searchableText.includes(normalized) || scorePlace(place, profile, query) > scorePlace(place, profile);
      })
      .map((place) => ({
        place,
        matchScore: scorePlace(place, profile, query),
      }))
      .sort((a, b) => {
        if (sortMode === "heat") return b.place.heat - a.place.heat;
        if (sortMode === "rating") return b.place.rating - a.place.rating;
        if (sortMode === "cost") return a.place.avgCost - b.place.avgCost;
        return b.matchScore - a.matchScore;
      });
  }, [area, budget, category, profile, query, sortMode]);

  const recommended = useMemo(() => recommendPlaces(profile, query, 3), [profile, query]);
  const trending = useMemo(() => [...places].sort((a, b) => b.heat - a.heat).slice(0, 4), []);
  const topRated = useMemo(() => [...places].sort((a, b) => b.rating - a.rating).slice(0, 4), []);

  function toggleSaved(placeId: string) {
    setSavedPlaces((current) =>
      current.includes(placeId) ? current.filter((id) => id !== placeId) : [...current, placeId],
    );
  }

  function updateProfile(next: Partial<UserProfile>) {
    setProfile((current) => ({ ...current, ...next }));
  }

  function toggleProfileArea(nextArea: string) {
    setProfile((current) => {
      const preferredAreas = current.preferredAreas.includes(nextArea)
        ? current.preferredAreas.filter((item) => item !== nextArea)
        : [...current.preferredAreas, nextArea];
      return { ...current, preferredAreas };
    });
  }

  function toggleInterest(interest: Interest) {
    setProfile((current) => {
      const interests = current.interests.includes(interest)
        ? current.interests.filter((item) => item !== interest)
        : [...current.interests, interest];
      return { ...current, interests };
    });
  }

  function handleAssistantSubmit(event: FormEvent) {
    event.preventDefault();
    const text = chatInput.trim();
    if (!text) return;

    setMessages((current) => [
      ...current,
      { role: "user", content: text },
      { role: "assistant", content: buildAssistantReply(text, profile) },
    ]);
    setChatInput("");
  }

  function askWithPrompt(prompt: string) {
    setMessages((current) => [
      ...current,
      { role: "user", content: prompt },
      { role: "assistant", content: buildAssistantReply(prompt, profile) },
    ]);
  }

  function askAboutPlace(place: Place) {
    const prompt = `帮我判断 ${place.name} 是否适合我，并给一个学生视角建议`;
    setMessages((current) => [
      ...current,
      { role: "user", content: prompt },
      { role: "assistant", content: buildAssistantReply(prompt, profile) },
    ]);
  }

  function addBuddyPost(placeId: string, name: string, message: string) {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    const post: BuddyPost = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      placeId,
      name: name.trim() || "HKGuide 用户",
      message: trimmedMessage,
      createdAt: new Date().toISOString(),
    };
    setBuddyPosts((current) => [post, ...current]);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="HKGuide 首页">
          <span className="brand-mark">HK</span>
          <span>
            <strong>HKGuide</strong>
            <small>Hong Kong Island Student Life</small>
          </span>
        </a>
        <nav className="topnav" aria-label="主导航">
          <a href="#explore">探索</a>
          <a href="#rankings">榜单</a>
          <a href="#assistant">AI 助手</a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-content">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={16} /> HKU 生活圈 MVP
            </span>
            <h1>HKGuide</h1>
            <p>把香港岛新生落地、吃喝玩购、学生优惠和结伴评价放进同一个智能指南。</p>
          </div>

          <form className="search-panel" onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="search">搜索地点、场景或需求</label>
            <div className="search-box">
              <Search size={20} />
              <input
                id="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="例如：HKU 附近平价晚饭、雨天展览、父母来港"
              />
            </div>
            <div className="hero-stats">
              <span>
                <strong>{places.length}</strong> 个种子地点
              </span>
              <span>
                <strong>{savedPlaces.length}</strong> 个收藏
              </span>
              <span>
                <strong>{buddyPosts.length}</strong> 条结伴留言
              </span>
            </div>
          </form>
        </div>
      </section>

      <main className="workspace" id="explore">
        <aside className="profile-panel" aria-label="个人偏好">
          <PanelTitle icon={<SlidersHorizontal size={18} />} title="个人偏好" />

          <div className="field-group">
            <span className="field-label">预算</span>
            <div className="segmented">
              {budgetOptions.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={profile.budget === item ? "active" : ""}
                  onClick={() => updateProfile({ budget: item })}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">节奏</span>
            <select
              value={profile.pace}
              onChange={(event) => updateProfile({ pace: event.target.value as UserProfile["pace"] })}
            >
              <option value="slow">轻松</option>
              <option value="normal">标准</option>
              <option value="packed">紧凑</option>
            </select>
          </div>

          <div className="field-group">
            <span className="field-label">常用区域</span>
            <div className="chip-grid">
              {areas.slice(0, 6).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={profile.preferredAreas.includes(item) ? "chip selected" : "chip"}
                  onClick={() => toggleProfileArea(item)}
                >
                  {profile.preferredAreas.includes(item) && <Check size={14} />}
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">兴趣标签</span>
            <div className="chip-grid">
              {interestOptions.map((interest) => (
                <button
                  type="button"
                  key={interest}
                  className={profile.interests.includes(interest) ? "chip selected" : "chip"}
                  onClick={() => toggleInterest(interest)}
                >
                  {profile.interests.includes(interest) && <Check size={14} />}
                  {interestLabel(interest)}
                </button>
              ))}
            </div>
          </div>

          <div className="recommend-box">
            <span className="field-label">当前最匹配</span>
            {recommended.map(({ place, score }) => (
              <button type="button" key={place.id} onClick={() => setSelectedPlace(place)}>
                <span>{place.name}</span>
                <strong>{score}</strong>
              </button>
            ))}
          </div>

          <button type="button" className="ghost-button" onClick={() => setProfile(defaultProfile)}>
            重置偏好
          </button>
        </aside>

        <section className="content-area">
          <div className="filters">
            <div className="category-tabs" aria-label="分类筛选">
              {categoryOptions.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={category === item.value ? "active" : ""}
                  onClick={() => setCategory(item.value)}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>

            <div className="filter-row">
              <label>
                区域
                <select value={area} onChange={(event) => setArea(event.target.value)}>
                  <option value="all">全部区域</option>
                  {areas.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                预算
                <select value={budget} onChange={(event) => setBudget(event.target.value as BudgetLevel | "all")}>
                  <option value="all">全部预算</option>
                  {budgetOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                排序
                <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)}>
                  <option value="match">智能匹配</option>
                  <option value="heat">本周热度</option>
                  <option value="rating">评分最高</option>
                  <option value="cost">花费最低</option>
                </select>
              </label>
            </div>
          </div>

          <section className="rankings" id="rankings">
            <RankingList title="本周热门" icon={<Flame size={18} />} places={trending} onSelect={setSelectedPlace} />
            <RankingList title="高分口碑" icon={<Star size={18} />} places={topRated} onSelect={setSelectedPlace} />
          </section>

          <div className="result-header">
            <div>
              <span className="eyebrow dark">
                <Compass size={15} /> Explore
              </span>
              <h2>{scoredPlaces.length} 个匹配结果</h2>
            </div>
            <span className="data-note">MVP 种子数据，正式运营前需核验</span>
          </div>

          <div className="place-grid">
            {scoredPlaces.map(({ place, matchScore }) => (
              <PlaceCard
                key={place.id}
                place={place}
                matchScore={matchScore}
                saved={savedPlaces.includes(place.id)}
                onToggleSaved={() => toggleSaved(place.id)}
                onSelect={() => setSelectedPlace(place)}
                onAsk={() => askAboutPlace(place)}
              />
            ))}
          </div>
        </section>

        <aside className="assistant-panel" id="assistant" aria-label="AI 助手">
          <PanelTitle icon={<Bot size={18} />} title="AI 助手" />
          <div className="quick-prompts">
            {quickPrompts.map((prompt) => (
              <button type="button" key={prompt} onClick={() => askWithPrompt(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          <div className="chat-window" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`chat-bubble ${message.role}`}>
                {message.content.split("\n").map((line, lineIndex) => (
                  <p key={lineIndex}>{line}</p>
                ))}
              </div>
            ))}
          </div>

          <form className="chat-form" onSubmit={handleAssistantSubmit}>
            <input
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              placeholder="告诉我你的需求"
            />
            <button type="submit" aria-label="发送">
              <Send size={18} />
            </button>
          </form>
        </aside>
      </main>

      {selectedPlace && (
        <PlaceDetail
          place={selectedPlace}
          saved={savedPlaces.includes(selectedPlace.id)}
          posts={buddyPosts.filter((post) => post.placeId === selectedPlace.id)}
          onClose={() => setSelectedPlace(null)}
          onToggleSaved={() => toggleSaved(selectedPlace.id)}
          onAddPost={addBuddyPost}
          onAsk={() => askAboutPlace(selectedPlace)}
        />
      )}
    </div>
  );
}

function PanelTitle({ icon, title }: { icon: JSX.Element; title: string }) {
  return (
    <div className="panel-title">
      <span>{icon}</span>
      <h2>{title}</h2>
    </div>
  );
}

function RankingList({
  title,
  icon,
  places: rankingPlaces,
  onSelect,
}: {
  title: string;
  icon: JSX.Element;
  places: Place[];
  onSelect: (place: Place) => void;
}) {
  return (
    <div className="ranking-list">
      <div className="ranking-title">
        {icon}
        <strong>{title}</strong>
      </div>
      {rankingPlaces.map((place, index) => (
        <button type="button" key={place.id} onClick={() => onSelect(place)}>
          <span>{index + 1}</span>
          <p>{place.name}</p>
          <small>{place.area}</small>
        </button>
      ))}
    </div>
  );
}

function PlaceCard({
  place,
  matchScore,
  saved,
  onToggleSaved,
  onSelect,
  onAsk,
}: {
  place: Place;
  matchScore: number;
  saved: boolean;
  onToggleSaved: () => void;
  onSelect: () => void;
  onAsk: () => void;
}) {
  return (
    <article className="place-card">
      <button type="button" className="image-button" onClick={onSelect} aria-label={`查看 ${place.name}`}>
        <img src={place.image} alt={place.name} loading="lazy" />
        <span className="category-badge">{categoryLabel(place.category)}</span>
      </button>

      <div className="place-body">
        <div className="place-title-row">
          <div>
            <h3>{place.name}</h3>
            <p>{place.englishName}</p>
          </div>
          <button
            type="button"
            className={saved ? "icon-button saved" : "icon-button"}
            onClick={onToggleSaved}
            aria-label={saved ? "取消收藏" : "收藏"}
            title={saved ? "取消收藏" : "收藏"}
          >
            <Bookmark size={18} />
          </button>
        </div>

        <div className="meta-row">
          <span>
            <Star size={15} /> {place.rating}
          </span>
          <span>
            <Flame size={15} /> {place.heat}
          </span>
          <span>
            <Ticket size={15} /> HK${place.avgCost}
          </span>
        </div>

        <p className="description">{place.description}</p>

        <div className="location-line">
          <Train size={16} />
          <span>
            {place.mtr} · 步行 {place.walkMinutes} 分钟
          </span>
        </div>

        <div className="tag-row">
          <span className="match-pill">{matchScore} 匹配</span>
          {place.discount && (
            <span className="discount-pill">
              <BadgePercent size={14} /> 出示学生证
            </span>
          )}
          {place.scenes.slice(0, 2).map((scene) => (
            <span key={scene}>{scene}</span>
          ))}
        </div>

        <p className="summary-line">{summarizeReviews(place)}</p>

        <div className="card-actions">
          <button type="button" onClick={onSelect}>
            <MessageCircle size={17} /> 详情
          </button>
          <button type="button" onClick={onAsk}>
            <Bot size={17} /> 问助手
          </button>
        </div>
      </div>
    </article>
  );
}

function PlaceDetail({
  place,
  saved,
  posts,
  onClose,
  onToggleSaved,
  onAddPost,
  onAsk,
}: {
  place: Place;
  saved: boolean;
  posts: BuddyPost[];
  onClose: () => void;
  onToggleSaved: () => void;
  onAddPost: (placeId: string, name: string, message: string) => void;
  onAsk: () => void;
}) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onAddPost(place.id, name, message);
    setMessage("");
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`${place.name} 详情`}>
      <section className="detail-panel">
        <button type="button" className="close-button" onClick={onClose} aria-label="关闭" title="关闭">
          <X size={20} />
        </button>

        <div className="detail-hero">
          <img src={place.image} alt={place.name} />
          <div>
            <span className="category-badge">{categoryLabel(place.category)}</span>
            <h2>{place.name}</h2>
            <p>{place.englishName}</p>
          </div>
        </div>

        <div className="detail-content">
          <div className="detail-main">
            <div className="detail-actions">
              <button type="button" onClick={onToggleSaved} className={saved ? "primary-action active" : "primary-action"}>
                <Heart size={18} /> {saved ? "已收藏" : "收藏"}
              </button>
              <button type="button" onClick={onAsk} className="primary-action">
                <Bot size={18} /> AI 判断
              </button>
            </div>

            <InfoBlock title="学生视角" text={place.whyStudentsLike} />
            <InfoBlock title="交通" text={place.transport} />
            <InfoBlock title="营业/可用时间" text={place.openingHours} />
            {place.discount && <InfoBlock title="学生优惠" text={place.discount} />}
            {place.pitfall && <InfoBlock title="避坑提醒" text={place.pitfall} />}

            <div className="detail-tags">
              {place.scenes.map((scene) => (
                <span key={scene}>{scene}</span>
              ))}
              {place.tags.map((tag) => (
                <span key={tag}>{interestLabel(tag)}</span>
              ))}
            </div>
          </div>

          <div className="detail-side">
            <div className="score-board">
              <div>
                <strong>{place.rating}</strong>
                <span>评分</span>
              </div>
              <div>
                <strong>{place.heat}</strong>
                <span>热度</span>
              </div>
              <div>
                <strong>HK${place.avgCost}</strong>
                <span>人均/预算</span>
              </div>
            </div>

            <section className="reviews">
              <h3>真实评价摘要</h3>
              <p>{summarizeReviews(place)}</p>
              {place.reviews.map((review) => (
                <div className="review-row" key={`${review.user}-${review.text}`}>
                  <strong>{review.user}</strong>
                  <span>{review.rating}</span>
                  <p>{review.text}</p>
                </div>
              ))}
            </section>

            <section className="buddy-board">
              <h3>结伴留言</h3>
              <form onSubmit={handleSubmit}>
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder="昵称" />
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="例如：这周六下午想找人一起去"
                  rows={3}
                />
                <button type="submit">
                  <Send size={16} /> 发布
                </button>
              </form>
              <div className="post-list">
                {posts.length === 0 && <p className="empty-text">还没有留言。</p>}
                {posts.map((post) => (
                  <div className="post-row" key={post.id}>
                    <strong>{post.name}</strong>
                    <time>{new Date(post.createdAt).toLocaleDateString("zh-Hans")}</time>
                    <p>{post.message}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}

function InfoBlock({ title, text }: { title: string; text: string }) {
  return (
    <section className="info-block">
      <h3>{title}</h3>
      <p>{text}</p>
    </section>
  );
}

export default App;

