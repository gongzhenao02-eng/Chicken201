extends AudioStreamPlayer
var clips = {}
func cue(kind):
    if not clips.has(kind):
        var length = 0.19 if kind=="jump" else 0.16 if kind=="hit" else 0.054
        var data = PackedByteArray()
        var x = 0.0
        var size = int(22050*length)
        data.resize(size*2)
        for i in size:
            var t = float(i)/22050
            var k = t/length
            x = x*0.72+randf_range(-0.14,0.14)
            var sample = x*sin(PI*k)*0.42 if kind=="jump" else (x+0.19*sin(t*(796 if kind=="hit" else 2310)))*exp(-7*k)
            data.encode_s16(i*2,int(sample*32767.0))
        var clip = AudioStreamWAV.new()
        clip.mix_rate = 22050
        clip.format = AudioStreamWAV.FORMAT_16_BITS
        clip.data = data
        clips[kind] = clip
    stream = clips[kind]
    play()
