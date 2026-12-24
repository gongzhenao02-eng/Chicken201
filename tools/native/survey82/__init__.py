"""V82 detail recipes shared by the web and native editions."""
from survey_batch import assemble, register, write_manifest

AREAS = [('track','田径场与球场'),('gym','综合体育馆'),('home','宿舍组团'),
         ('commons','社区中心与连廊'),('academic','学术楼与创新楼'),
         ('public','图书馆与公共建筑'),('court','会议中心与水庭'),
         ('green','西溪与天文台'),('ring','校园环路')]

def bake(S):
    return assemble(S, __name__, AREAS, 82, 'D')

def install(S, objects, add, layout, data):
    register(bake, S, objects, add, layout, data)

def manifest():
    write_manifest(bake, 82)
