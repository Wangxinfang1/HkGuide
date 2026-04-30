import { places } from "../data/places";
import type { BudgetLevel, Interest, Place, UserProfile } from "../types";

const budgetRank: Record<BudgetLevel, number> = {
  $: 1,
  $$: 2,
  $$$: 3,
};

const keywordMap: Array<{ keywords: string[]; interests: Interest[]; category?: Place["category"] }> = [
  { keywords: ["便宜", "省钱", "平价", "预算", "cheap", "低成本"], interests: ["cheap"] },
  { keywords: ["优惠", "折扣", "学生证", "discount"], interests: ["discount"] },
  { keywords: ["拍照", "出片", "照片", "photo", "打卡"], interests: ["photo"] },
  { keywords: ["安静", "学习", "自习", "quiet", "study"], interests: ["quiet", "study"] },
  { keywords: ["结伴", "朋友", "社交", "组队", "social"], interests: ["social"] },
  { keywords: ["爸妈", "父母", "家人", "parents"], interests: ["parents"] },
  { keywords: ["下雨", "雨天", "室内", "rain"], interests: ["rainy"] },
  { keywords: ["徒步", "爬山", "晨跑", "hiking"], interests: ["hiking"], category: "attraction" },
  { keywords: ["本地", "街区", "local"], interests: ["local"] },
  { keywords: ["吃", "饭", "餐厅", "美食", "food"], interests: ["cheap", "local"], category: "food" },
  { keywords: ["买", "购物", "宿舍", "用品", "shopping"], interests: ["study"], category: "shopping" },
  { keywords: ["办", "证件", "电话卡", "银行", "八达通", "service"], interests: ["study"], category: "service" },
];

export function summarizeReviews(place: Place) {
  const dimensionCount = place.reviews
    .flatMap((review) => review.dimensions)
    .reduce<Record<string, number>>((acc, dimension) => {
      acc[dimension] = (acc[dimension] ?? 0) + 1;
      return acc;
    }, {});

  const topDimensions = Object.entries(dimensionCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([dimension]) => dimensionLabel(dimension));

  return `${topDimensions.join("、")}被反复提到。${place.reviews[0]?.text ?? place.whyStudentsLike}`;
}

export function scorePlace(place: Place, profile: UserProfile, query = "") {
  const signals = extractSignals(query);
  let score = place.rating * 12 + place.heat * 0.55;

  if (profile.preferredAreas.includes(place.area)) score += 14;
  if (budgetRank[place.budget] <= budgetRank[profile.budget]) score += 10;
  if (place.discount) score += 5;

  profile.interests.forEach((interest) => {
    if (place.tags.includes(interest)) score += 7;
  });

  signals.interests.forEach((interest) => {
    if (place.tags.includes(interest)) score += 12;
  });

  if (signals.category && place.category === signals.category) score += 16;
  signals.areas.forEach((area) => {
    if (place.area.toLowerCase().includes(area) || place.mtr.toLowerCase().includes(area)) score += 18;
  });

  if (query && place.name.toLowerCase().includes(query.toLowerCase())) score += 20;
  if (query && place.englishName.toLowerCase().includes(query.toLowerCase())) score += 20;

  return Math.round(score);
}

export function recommendPlaces(profile: UserProfile, query = "", limit = 5) {
  return places
    .map((place) => ({
      place,
      score: scorePlace(place, profile, query),
      reason: explainMatch(place, profile, query),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function buildAssistantReply(message: string, profile: UserProfile) {
  const results = recommendPlaces(profile, message, 3);
  const signals = extractSignals(message);
  const paceText = profile.pace === "slow" ? "轻松一点" : profile.pace === "packed" ? "紧凑一点" : "正常节奏";
  const opener = signals.category
    ? `我会按“${categoryLabel(signals.category)}”优先推荐，并保持${paceText}。`
    : `我会按你的预算、区域和兴趣做一个${paceText}的学生视角方案。`;

  const lines = results.map(({ place, reason }, index) => {
    const order = index + 1;
    return `${order}. ${place.name}｜${place.area}｜约 HK$${place.avgCost}：${reason}`;
  });

  const route = results.map(({ place }) => place.mtr).join(" -> ");
  const reminder = results.some(({ place }) => place.pitfall)
    ? "小提醒：热门餐厅、展览和证件办理信息会变动，出发或提交前请再核验一次官方/门店信息。"
    : "小提醒：收藏后可以在卡片里发结伴留言，适合找同学一起去。";

  return `${opener}\n\n${lines.join("\n")}\n\n推荐路线：${route}\n\n${reminder}`;
}

export function extractSignals(text: string) {
  const normalized = text.toLowerCase();
  const interests = new Set<Interest>();
  let category: Place["category"] | undefined;
  const areas: string[] = [];

  keywordMap.forEach((item) => {
    if (item.keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))) {
      item.interests.forEach((interest) => interests.add(interest));
      if (item.category) category = item.category;
    }
  });

  ["hku", "kennedy", "坚尼地城", "central", "中环", "wan chai", "湾仔", "causeway", "铜锣湾", "上环", "sheung wan"].forEach(
    (area) => {
      if (normalized.includes(area)) areas.push(area);
    },
  );

  return { interests: Array.from(interests), category, areas };
}

function explainMatch(place: Place, profile: UserProfile, query: string) {
  const reasons = [];
  if (profile.preferredAreas.includes(place.area)) reasons.push("在你的常用生活圈内");
  if (budgetRank[place.budget] <= budgetRank[profile.budget]) reasons.push("预算压力较低");
  if (place.discount) reasons.push("有学生友好信息");
  if (place.tags.some((tag) => profile.interests.includes(tag))) reasons.push("匹配你的兴趣标签");
  if (query) reasons.push(`和“${query.slice(0, 18)}”的需求接近`);
  reasons.push(place.whyStudentsLike);
  return reasons.slice(0, 3).join("，");
}

function dimensionLabel(dimension: string) {
  const labels: Record<string, string> = {
    value: "性价比",
    transport: "交通",
    service: "服务",
    taste: "口味",
    view: "环境",
    queue: "排队",
  };
  return labels[dimension] ?? dimension;
}

export function categoryLabel(category: Place["category"]) {
  const labels: Record<Place["category"], string> = {
    attraction: "景点",
    food: "美食",
    shopping: "购物",
    service: "服务",
  };
  return labels[category];
}

export function interestLabel(interest: Interest) {
  const labels: Record<Interest, string> = {
    cheap: "平价",
    discount: "学生优惠",
    photo: "拍照",
    quiet: "安静",
    social: "结伴",
    parents: "父母来港",
    rainy: "雨天",
    study: "学习生活",
    hiking: "徒步",
    local: "本地感",
  };
  return labels[interest];
}

