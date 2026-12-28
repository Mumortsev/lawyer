"""Render transparent components with Blender 4.3. Run from repository root:
blender -b --factory-startup -t 2 -P scripts/gas-hardware.py
Dimensions in tube diameters. Camera along +Z looking down, Y points up.
"""
from pathlib import Path
from math import sin, cos, radians, pi
import bpy
from mathutils import Vector

target = Path.cwd()/'apps/gas-jurist93/public/assets/hardware'
target.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
scene = bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=64
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=90
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - High Contrast'
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.26,.31,1)
bpy.ops.object.camera_add(location=(0,0,20))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
for xyz,color,watts,size,height in [
        ((-4,2,6),(1,.95,.8),730,2,9), ((6,0,2),(.85,.92,1),550,1,10),
        ((0,6,-3),(1,.86,.54),850,7,3), ((-1,-5,4),(.88,.9,1),90,4,2)]:
    bpy.ops.object.light_add(type='AREA',location=xyz)
    lamp=bpy.context.object
    lamp.rotation_euler=(-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
    lamp.data.shape='RECTANGLE'
    lamp.data.size=size
    lamp.data.size_y=height
    lamp.data.energy=watts
    lamp.data.color=color

def finish(name, rgb, metal, rough):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    return m

gold=finish('Safety yellow',(1,.54,.001),.64,.32)
steel=finish('Steel',(.43,.47,.54),.92,.21)
soot=finish('Gasket',(.016,.022,.028),.18,.39)
brass=finish('Brass',(.65,.32,.073),.88,.27)
red=finish('Vermilion',(.76,.032,.006),.44,.2)
iron=finish('Cast metal',(.115,.14,.16),.86,.34)
parts=[]
def add(mat,bevel=0,smooth=True):
    o=bpy.context.object
    o.data.materials.append(mat)
    if bevel:
        edge=o.modifiers.new('Chamfer','BEVEL')
        edge.width=bevel
        edge.segments=3
    if smooth:
        for face in o.data.polygons: face.use_smooth=True
        if bevel:o.modifiers.new('Normals','WEIGHTED_NORMAL')
    parts.append(o)
    return o

def rod(x,y,z,r,h,mat,axis='y',bevel=.012,n=64):
    rotation={'y':(pi/2,0,0),'x':(0,pi/2,0),'z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(x,y,z),rotation=rotation)
    return add(mat,bevel,n>8)

def ring(x,y,z,r,gauge,mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=gauge,location=(x,y,z),major_segments=80)
    add(mat)

def turn(x,y,r,start,end):
    curve=bpy.data.curves.new('Elbow','CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=.5
    curve.bevel_resolution=10
    path=curve.splines.new('POLY')
    path.points.add(48)
    for i,p in enumerate(path.points):
        a=radians(start+(end-start)*i/48)
        p.co=(x+r*cos(a),y+r*sin(a),0,1)
    o=bpy.data.objects.new('Bend',curve)
    curve.materials.append(gold)
    bpy.context.collection.objects.link(o)
    parts.append(o)

def render(name,w,h,x=0,y=0):
    cam.location=(x,y,20)
    cam.data.ortho_scale=max(w,h)
    scene.render.resolution_x=int(80*w)
    scene.render.resolution_y=int(80*h)
    scene.render.filepath=str(target/(name+'.webp'))
    bpy.ops.render.render(write_still=True)
    for o in parts:bpy.data.objects.remove(o,do_unlink=True)
    parts.clear()

def joint(y):
    rod(0,y,0,.7,.88,iron)
    for d in (-1,1):
        for off,r,h,mat in [(.06,.91,.095,soot),(.195,.94,.18,steel),(.37,.664,.24,brass),(.498,.59,.08,steel)]:
            rod(0,y+d*off,0,r,h,mat)
    for x in (-.77,-.38,.38,.77):
        z=(.78**2-x*x)**.5
        rod(x,y,z,.063,.76,iron)
        for d in (1,-1):rod(x,y+.34*d,z,.106,.12,steel,n=6)

rod(0,0,0,.5,2,gold)
render('tube',1,1)
joint(0)
render('joint',2,1.25)
rod(0,0,0,.62,.48,brass,n=8)
for y in (-.27,.27):rod(0,y,0,.585,.12,steel)
render('band',1.5,1)

# Entry from the house, base centre (-4,0). Tail joins the vertical run at y=-2.
rod(-2.65,0,0,.5,2.95,gold,'x')
turn(-1.25,-1.25,1.25,0,90)
rod(0,-1.65,0,.5,.82,gold)
for x,r,w,m in [(-4.33,.93,.24,iron),(-4.15,.88,.17,steel),(-3.85,.68,.44,brass),(-3.59,.66,.095,steel),(-1.34,.55,.13,brass)]:
    rod(x,0,0,r,w,m,'x')
render('outlet',6,3,-2,-.5)

# The last 90 degree bend mates with a separate flanged socket.
rod(0,1.72,0,.5,1.7,gold)
turn(-1.12,1.12,1.12,-90,0)
rod(-1.88,0,0,.5,1.54,gold,'x')
for x,r,w,m in [(-1.22,.55,.12,brass),(-2.04,.64,.27,brass),(-2.36,.41,.42,steel)]:
    rod(x,0,0,r,w,m,'x')
render('plug',4,3.5,-1,.75)
for x,r,w,m in [(-3.61,1.12,.32,iron),(-3.44,1,.22,steel),(-3.02,.795,.67,brass),(-2.79,.83,.092,iron),(-2.55,.72,.24,steel)]:
    rod(x,0,0,r,w,m,'x')
for y in (-.91,-.44,.44,.91):
    rod(-3.3,y,(1-y*y)**.5,.117,.18,steel,'x',n=6)
render('socket',2,2.5,-3,0)

rod(0,0,0,.5,5.3,gold)
for d in (-1,1):joint(d*1.94)
rod(0,0,0,.66,3,brass)
rod(0,0,.45,.95,1.1,iron,'z')
rod(0,0,1,.78,.26,brass,'z',n=8)
rod(0,0,1.12,.43,.48,steel,'z')
render('valve',2,5.25)
ring(0,0,0,1.45,.17,red)
for i in range(6):
    a=pi*i/3
    spoke=rod(.84*cos(a),.84*sin(a),0,.115,1.16,red)
    spoke.rotation_euler=(pi/2,0,a+pi/2)
rod(0,0,0,.44,.43,red,'z')
rod(0,0,.24,.31,.16,steel,'z',n=6)
rod(0,0,.33,.15,.07,iron,'z')
render('wheel',3.5,3.5)
