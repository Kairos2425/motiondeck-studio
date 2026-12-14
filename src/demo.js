export const DEMO = {
  topic: '城市热岛：一条街怎样变凉？',
  audience: '社区与城市设计团队',
  theme: 'paper',
  motion: 'sketch',
  status: 'grounded',
  sources: [
    { id: 1, title: 'What Are Heat Islands?', provider: '美国环保署 EPA', url: 'https://www.epa.gov/heatislands/what-are-heat-islands', text: '美国研究综述发现，城区白天气温通常比周边高约 1–7°F，夜间约高 2–5°F。建筑材料、绿量和通风条件都会改变温差。' },
    { id: 2, title: 'Using Trees and Vegetation to Reduce Heat Islands', provider: '美国环保署 EPA', url: 'https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands', text: '树木和其他植被提供遮阴，同时通过蒸散带走热量。用树木为建筑和铺装表面遮阴尤其有效。' },
  ],
  slides: [
    { title: '城市热岛：一条街怎样变凉？', kicker: '城市设计案例', label: '封面', type: 'cover', accent: 'green', subtitle: '从两个测温点开始，找出社区最需要遮阴的地方。', blocks: [{ title: '现场问题', text: '同一条街，为什么走到树下就觉得凉快？' }, { title: '这次的任务', text: '找出热暴露高、又有条件先改造的路段。' }], note: '请听众回想日常出门时最晒的一小段路。' },
    { title: '城区和周边的温差持续到夜间', type: 'metric', label: '数据', kicker: '美国多城市研究', accent: 'orange', subtitle: '下列范围来自美国研究综述，社区本地温差需现场测量。', sourceIds: [1], blocks: [{ title: '白天', text: '城区较周边高约 1–7°F', metric: '1–7°F', sourceIds: [1] }, { title: '夜间', text: '城区较周边高约 2–5°F', metric: '2–5°F', sourceIds: [1] }], note: '说明比较对象是城区和周边，不能直接用作项目预测。' },
    { title: '街区为什么容易积热？', type: 'chain', label: '机制', kicker: '热量的去向', accent: 'pink', subtitle: '从街道表面、遮阴和气流三个方向排查。', sourceIds: [1], blocks: [{ title: '铺装吸热', text: '道路、屋面等人造表面吸收并释放太阳热量。', sourceIds: [1] }, { title: '树荫稀少', text: '缺少植被的地方，遮阴和蒸散降温都较弱。', sourceIds: [1, 2] }, { title: '气流受限', text: '楼间距和街道形态会影响通风与散热。', sourceIds: [1] }], note: '在现场记录街道的方向和树荫位置。' },
    { title: '用配对测量找出最热路段', type: 'timeline', label: '步骤', kicker: '社区试点', accent: 'blue', subtitle: '建议方案，同一时段比较有树荫和暴晒的相近点位。', blocks: [{ title: '选点', text: '找出两处铺装相近、遮阴状况不同的点位。' }, { title: '同步测温', text: '统一设备、测温高度和时间，记录天气与遮阴。' }, { title: '复测', text: '在不同日期重复记录，保留原始数据。' }], note: '统一测量方式，尽量只让遮阴条件变化。' },
    { title: '保留树荫，同时检查补树的条件', type: 'compare', label: '对照', kicker: '改造选择', accent: 'green', subtitle: '树荫减少太阳直射，植被蒸散也可帮助降温。', sourceIds: [2], blocks: [{ title: '现有树冠', text: '找出现有阴凉路段，优先保留健康树木。' }, { title: '新增遮阴', text: '检查候选点位的土壤、供水与后续维护条件。' }], note: '请规划和养护人员一起确认候选点。' },
    { title: '试点前需要确认什么？', type: 'checklist', label: '检查表', kicker: '试点准备', accent: 'yellow', subtitle: '先把改造目标和复测安排写下来。', blocks: [{ title: '暴晒路段', text: '是否覆盖行人经常等候或停留的位置？' }, { title: '维护责任', text: '谁负责浇水、巡检与修剪？' }, { title: '效果复测', text: '谁在什么时间沿用原点位和方法？' }], note: '请团队给每条任务落一个姓名和日期。' },
    { title: '你会从哪一段路开始？', type: 'qa', label: '行动', kicker: '现场讨论', accent: 'orange', subtitle: '选一个常走的路段，确定两个测温点和复测日期。', blocks: [{ title: '先约一个时间', text: '带上路线地图，一起沿街记录遮阴条件。' }], note: '请现场小组把点位标在同一张路线图上。' },
  ],
}
