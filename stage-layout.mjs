export const chapters = [
 {name:'填充与分块',purpose:'把任意长度的输入整理成可以逐块处理的格式。',input:'原文的 UTF-8 字节和原始长度 L（位）。',output:'一个或多个 512 位块，末尾保存原始长度。',rules:['填充后 = 原文 ‖ 1 ‖ k 个 0 ‖ BE64(L)','k = (448 − (L + 1)) mod 512'],legend:'‖ 表示拼接；BE64(L) 表示用 64 位从高位到低位写下原始长度。'},
 {name:'消息字扩展',purpose:'为本块的 64 轮计算准备每轮要用的一个消息字。',input:'当前 512 位块（64 字节）。',output:'64 个 32 位消息字 W[0]…W[63]。',rules:['W[t] = BE32(块内字节 4t…4t+3)　（t = 0…15）','W[t] = (σ1(W[t−2]) + W[t−7] + σ0(W[t−15]) + W[t−16]) mod 2³²　（t = 16…63）'],legend:'W[0] 就是字表里的 W0。公式从 0 编号；BE32 按最高位字节在前读取。带 0x 的数是十六进制。'},
 {name:'64 轮混合',purpose:'把本块的信息逐轮混入 8 个工作值。',input:'块起始的 8 个状态字、64 个消息字 W[t] 和 64 个轮常数 K[t]。',output:'64 轮结束后得到 8 个工作值，交给「状态接力」。',rules:['T1 = (h + Σ1(e) + Ch(e,f,g) + K[t] + W[t]) mod 2³²','T2 = (Σ0(a) + Maj(a,b,c)) mod 2³²','新 a…h = (T1 + T2, a, b, c, d + T1, e, f, g)（两项加法都取低 32 位）'],legend:'公式右边的 a…h 都是轮前值。W[t] 是这一轮的消息字，K[t] 是这一轮的固定常数。所有加法都只保留低 32 位。'},
 {name:'状态接力',purpose:'把 64 轮的结果加回本块起始状态，更新整条消息的计算结果。',input:'块起始状态 H_in 和第 64 轮后的工作值 V，各 8 个字。',output:'新状态 H_out；交给下一块，或在最后一块结束时拼成摘要。',rules:['H_out[j] = (H_in[j] + V[j]) mod 2³²　（j = 0…7）','还有下一块：下一块的 H_in = 当前的 H_out','最后一块：摘要 = H_out[0] ‖ … ‖ H_out[7]'],legend:'逐列相加，传给下一块。j 是列号，每列独立相加，不向下一列进位。'}
];
export const roundSteps = [
 ['取本轮数据', '读 W[t]、K[t] 和轮前 a…h'],
 ['算 T1', '混入 W[t]、K[t]，用来更新 a 和 e'],
 ['算 T2', '只用轮前 a、b、c，不依赖 T1'],
 ['写回 8 个值', 'T1 和 T2 一起更新 a；其余值同时更新'],
];
export function activeRule(stage,step,lastBlock=true){
 if(stage===1)return step<16?0:1;
 if(stage===2)return step%4-1;
 if(stage===3)return step===0?-1:step===1?0:lastBlock?2:1;
 return step===2?1:0;
}
