extends RefCounted
# Bilingual pages for the F night painter. Keep indices stable across saves.
const FIRST = [
    [
        "你走过来的时候，有没有发现，天已经黑了？我在这里站久了，得看进来的人，在第几幅画前把脚步放慢，才知道外面是什么时候。",
        "Did you notice it grew dark as you walked? I’ve stood here so long I tell the time by watching where people slow down."
    ],
    [
        "傍晚，大家爱在那扇红窗边坐一会儿。有次一个学生坐到天黑，走之前，拿袖口把玻璃上自己的倒影擦了擦。那当然擦不掉。",
        "At dusk people sit by the red window. One student stayed until dark. Before leaving, she tried to wipe her reflection off the glass with her sleeve. Of course it wouldn’t come off."
    ],
    [
        "她说，想看清对岸还有哪间教室亮着灯。我后来才想起来，教室里的人望过来，大概也只能看见自己的脸。",
        "She wanted to see which classroom across the lake still had a light on. Only later did I think that anyone looking back from there would probably see their own face, too."
    ],
    [
        "看见我旁边那个空画框了吗？我试过把两扇窗都画进去。画到最后，隔在中间的那片水，倒比两边的楼都亮。",
        "See that empty frame beside me? I tried to paint both windows in it. By the time I was done, the water between them was brighter than either building."
    ],
    [
        "那幅画还差最后一笔。我想借你熟悉的地方，试一试这点黄。要是能把这片夜空带回学校，你想先把它放在哪儿？",
        "That painting still needs one last stroke. I’d like to try this bit of yellow somewhere you know well. If you could take this sky back to campus, where would you put it first?"
    ]
]
const RETURNING = [
    [
        "那天的夜空，你后来放在哪儿了？我一直记得你的第一句话。",
        "Where did you put that night sky in the end? I still remember your first answer."
    ],
    [
        "你走以后，我把画往右挪了一点。白天能看见一排窗，到了夜里，窗玻璃里刚好能映出站在这里的人。",
        "After you left, I moved the painting a little to the right. In daylight you can see a row of windows. At night the glass catches the person standing right here."
    ],
    [
        "我在调色板上还留了一点黄。今天，你愿意陪我再试一个地方吗？",
        "I’ve kept a little yellow on the palette. Would you try another place with me tonight?"
    ]
]
const ANSWERS = [
    [
        "放在湖心亭的水里。",
        "In the water by the lake pavilion."
    ],
    [
        "放在 AB 的玻璃上。",
        "On the windows of AB."
    ],
    [
        "放在回宿舍的路上。",
        "On the walk back to my dorm."
    ]
]
const REPLY = [
    [
        [
            "湖心亭。那儿的水面很少有一整分钟是平的。笔刚落下去，一阵风就替我改了主意。",
            "The lake pavilion. The water there hardly holds still for a whole minute. As soon as I put my brush down, the wind changes my mind for me."
        ],
        [
            "你回去路过那幅《罗讷河上的星夜》，可以看一眼岸边的灯。水把它们拉得很长，一直铺到那对散步的人脚下。",
            "On your way back, look at the lamps in Starry Night Over the Rhône. The river stretches them into long paths, almost to the feet of the couple out for a walk."
        ],
        [
            "好。让每一颗星星，都有两个住处。天上那颗留着辨方向，水里这一颗，就让它跟着你走。",
            "Good. Then every star will have two homes. Keep the one in the sky to find your way. Let the one in the water walk with you."
        ]
    ],
    [
        [
            "AB 的玻璃？那我得少用一点黄。教室里已经亮着灯了，添得太多，连黑板上的字都看不清。",
            "The windows of AB? I’ll go easy on the yellow. The classroom lights are already on. Too much more and you couldn’t read the board."
        ],
        [
            "我把这一点放在窗角，靠近最后一排。写到一半抬起头的人，能先看见它。",
            "I’ll put a little in the corner, near the back row. Whoever looks up halfway through a sentence will see it first."
        ],
        [
            "那就让最后一间亮着灯的教室，也有一扇朝向银河的窗。至于还没写完的那句，等一等也无妨。",
            "Then even the last classroom with the lights on will have a window onto the Milky Way. The rest of that sentence can wait a little."
        ]
    ],
    [
        [
            "回宿舍的路。画这段路，我得先知道你习惯走哪一边。靠水的那边风大，靠楼的那边能听见有人在练琴。",
            "The walk home. I’d have to know which side you take. It’s windy by the water. Close to the buildings you can hear someone practising the piano."
        ],
        [
            "有一晚我听见同一个小节弹了七遍。第八遍没响。我在楼下站了一会儿，才发觉自己竟然在等。",
            "One night I heard the same bar seven times. There was no eighth. I stood outside for a little while before I realised I was waiting for it."
        ],
        [
            "那我把星星放低一点。你走慢些。说不定，走到转角时，就能听见下一小节了。",
            "I’ll hang the stars a little lower. Take your time. By the time you turn the corner, you might hear the next bar."
        ]
    ]
]
