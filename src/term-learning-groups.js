// Ordered, deliberately curated learning groups. Stable question IDs are unchanged.
export const termGroups=Object.freeze([
  {
    "id": "normalization",
    "label": "正規化の基本",
    "ids": [
      "nf-1",
      "nf-2",
      "nf-3"
    ]
  },
  {
    "id": "set-operations",
    "label": "集合演算",
    "ids": [
      "ra-union",
      "ra-intersect",
      "ra-difference"
    ]
  },
  {
    "id": "select-project",
    "label": "選択・射影",
    "ids": [
      "ra-select",
      "ra-project"
    ]
  },
  {
    "id": "join-product",
    "label": "結合・直積",
    "ids": [
      "ra-product",
      "ra-join"
    ]
  },
  {
    "id": "isolation",
    "label": "隔離性水準",
    "ids": [
      "iso-ru",
      "iso-rc",
      "iso-rr",
      "iso-ser"
    ]
  },
  {
    "id": "read-anomalies",
    "label": "読取り異常",
    "ids": [
      "iso-dirty",
      "iso-nonrepeat",
      "iso-phantom"
    ]
  },
  {
    "id": "deferred-constraints",
    "label": "制約の遅延検査",
    "ids": [
      "con-immediate",
      "con-deferred",
      "con-deferrable",
      "con-initially-immediate",
      "con-initially-deferred",
      "con-set-constraints"
    ]
  },
  {
    "id": "public-key",
    "label": "公開鍵暗号・RSA",
    "ids": [
      "crypto-public",
      "crypto-rsa"
    ]
  },
  {
    "id": "signature-hash",
    "label": "デジタル署名・ハッシュ",
    "ids": [
      "crypto-hash",
      "crypto-sign"
    ]
  },
  {
    "id": "key-agreement",
    "label": "鍵共有・前方秘匿性",
    "ids": [
      "crypto-ecdh",
      "crypto-forward"
    ]
  },
  {
    "id": "symmetric",
    "label": "共通鍵暗号・AES",
    "ids": [
      "crypto-symmetric",
      "crypto-aes"
    ]
  },
  {
    "id": "recovery-objectives",
    "label": "RPO・RTO",
    "ids": [
      "lq-rpo",
      "lq-rto"
    ]
  },
  {
    "id": "division-operations",
    "label": "商演算と関連する関係演算",
    "ids": [
      "ra-division",
      "ra-product",
      "ra-project",
      "ra-difference",
      "ra-select",
      "ra-union"
    ]
  },
  {
    "id": "xp-team-practices",
    "label": "XPのチーム開発プラクティス",
    "ids": [
      "xp-pair",
      "xp-collective",
      "xp-ci"
    ]
  }
].map(g=>Object.freeze({...g,ids:Object.freeze(g.ids)})));
export function groupRelatedTerms(ids,preferredGroupId){
 const pending=new Set(ids),result=[];
 const preferred=termGroups.find(g=>g.id===preferredGroupId);
 if(preferred&&preferred.ids.filter(x=>pending.has(x)).length>=2){result.push({group:preferred});for(const x of preferred.ids)pending.delete(x);}
 const standardGroups=termGroups.filter(g=>g.id!=='division-operations');
 for(const id of ids){if(!pending.has(id))continue;
 const group=standardGroups.find(g=>g.ids.includes(id));
 if(group&&group.ids.filter(x=>pending.has(x)).length>=2){result.push({group});for(const x of group.ids)pending.delete(x);}
 else{result.push({term:id});pending.delete(id);}
 }return result;
}
