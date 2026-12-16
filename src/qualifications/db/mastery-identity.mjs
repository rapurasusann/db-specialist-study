// MASTERY-02: fixed identity groups, based on repository source audit 2026-12-16.
// IDs are stable listing IDs, not mutable hashes. No fuzzy matching.
// Unconfirmed candidates remain separate. No runtime integration in this stage.
export const identicalQuestionGroups=Object.freeze([
  [
    "2023:am2:3",
    "2025:am2:2"
  ],
  [
    "2016:am2:13",
    "2025:am2:17"
  ],
  [
    "2017:am2:6",
    "2020:am2:4"
  ],
  [
    "2017:am2:12",
    "2019:am2:12",
    "2022:am2:10"
  ],
  [
    "2017:am2:13",
    "2019:am2:13",
    "2021:am2:9"
  ],
  [
    "2017:am2:18",
    "2021:am2:14"
  ],
  [
    "2018:am2:4",
    "2022:am2:5"
  ],
  [
    "2018:am2:9",
    "2022:am2:11"
  ],
  [
    "2018:am2:11",
    "2020:am2:11"
  ],
  [
    "2018:am2:17",
    "2023:am2:16"
  ],
  [
    "2018:am2:19",
    "2020:am2:17"
  ],
  [
    "2019:am2:7",
    "2021:am2:5"
  ],
  [
    "2019:am2:16",
    "2021:am2:15"
  ],
  [
    "2019:am2:21",
    "2021:am2:20"
  ],
  [
    "2020:am2:2",
    "2022:am2:1"
  ],
  [
    "2020:am2:15",
    "2022:am2:16",
    "2024:am2:16"
  ],
  [
    "2021:am2:1",
    "2023:am2:1"
  ],
  [
    "2021:am2:11",
    "2024:am2:11"
  ],
  [
    "2016:am2:1",
    "2025:am2:3"
  ],
  [
    "2016:am2:5",
    "2018:am2:2"
  ],
  [
    "2018:am2:10",
    "2020:am2:10"
  ],
  [
    "2019:am2:3",
    "2021:am2:2"
  ],
  [
    "2020:am2:8",
    "2022:am2:8"
  ]
].map(group=>Object.freeze(group)));
const aliases=new Map();
for(const group of identicalQuestionGroups){
 for(const id of group){
  if(aliases.has(id))throw Error('Duplicate identity membership: '+id);
  aliases.set(id,group[0]);
 }
}
export function masteryQuestionId(id){
 if(typeof id!=='string'||!id.trim())throw new TypeError('Question ID required');
 return aliases.get(id)||id;
}
