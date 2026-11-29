export function newMission(){return {started:false,index:0,complete:false};}
export function visit(state,id,order=['pillars','arch','split']){
 if(state.complete)return 'done';
 if(!state.started)return 'before';
 if(id==='lookout'){if(state.index===order.length){state.complete=true;return 'complete';}return 'wrong';}
 if(order.slice(0,state.index).includes(id))return 'done';
 if(id!==order[state.index])return 'wrong';
 state.index++;return 'found';
}
