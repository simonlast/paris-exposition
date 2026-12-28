q=Y;ab=np.c_[np.abs(q[:,0]),q[:,1:]];near=lambda p,r,s:1-sm((np.linalg.norm(ab-np.array(p),axis=1)-r)/s)
g=np.full(N,np.log(.085)) # back, arms, thighs, chest
def put(w,l):
    global g;g=g*(1-w)+np.log(l)*w
put(sm((q[:,1]-.70)/.03),.05);put(sm((q[:,1]-.72)/.04)*sm((.03-q[:,2])/.06),.12)                                      # head and hair
put(near((0,.80,.19),.10,.03),.034)                                 # face
put(near((.075,.80,.17),.02,.03),.06)                               # cheeks
for p,r,s,l in(((.055,.873,.185),.03,.018,.0135),((0,.82,.23),.032,.02,.0185),((0,.767,.215),.034,.02,.0165),((.066,.975,.19),.03,.02,.011),((.12,.76,.13),.04,.03,.019),((.05,.2,.5),.11,.05,.015)):put(near(p,r,s),l)
put(sm((.17-q[:,1])/.03)*sm((q[:,2]-.12)/.05),.015)                 # goat's hair and hooves
put(sm((ab[:,2]-.2)/.04)*sm((.09-ab[:,0])/.02)*sm((q[:,1]-.27)/.04)*sm((.47-q[:,1])/.03)*sm((.36-q[:,2])/.04),.013)
put(sm((q[:,1]-.895)/.012)*sm((.945-q[:,1])/.015)*sm((q[:,2]-.12)/.04),.017) # edge of the fringe
# # tufts at the knees
for _ in range(30):g=A@g
l=np.exp(g)
