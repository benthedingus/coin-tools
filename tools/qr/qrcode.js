/*
 * Minimal QR Code generator (Model 2, byte mode)
 * Supports versions 1-40, ECC levels L/M/Q/H.
 * No dependencies. For small browser tools.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.QR = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // GF(256)
  var EXP = new Uint8Array(512);
  var LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1; if (x & 256) x ^= 0x11d;
    }
    for (var i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function gfMul(a,b){ if(a===0||b===0) return 0; return EXP[LOG[a]+LOG[b]]; }
  function polyMul(p,q){ var out=new Uint8Array(p.length+q.length-1); for(var i=0;i<p.length;i++) for(var j=0;j<q.length;j++) out[i+j]^=gfMul(p[i],q[j]); return out; }
  function rsGen(n){ var g=new Uint8Array([1]); for(var i=0;i<n;i++) g=polyMul(g,new Uint8Array([1,EXP[i]])); return g; }
  function rsEncode(data,nsym){ var gen=rsGen(nsym); var buf=new Uint8Array(data.length+nsym); buf.set(data,0); for(var i=0;i<data.length;i++){ var c=buf[i]; if(c!==0) for(var j=1;j<gen.length;j++) buf[i+j]^=gfMul(gen[j],c);} return buf.slice(data.length); }

  // ECC table: [ecPerBlock, count1, data1, (count2, data2)?]
  var ECC = [
    null,
    [[7,1,19],[10,1,16],[13,1,13],[17,1,9]],
    [[10,1,34],[16,1,28],[22,1,22],[28,1,16]],
    [[15,1,55],[26,1,44],[18,2,17],[22,2,13]],
    [[20,1,80],[18,2,32],[26,2,24],[16,4,9]],
    [[26,1,108],[24,2,43],[18,2,15,2,16],[22,2,11,2,12]],
    [[18,2,68],[16,4,27],[24,4,19],[28,4,15]],
    [[20,2,78],[18,4,31],[18,2,14,4,15],[26,4,13,1,14]],
    [[24,2,97],[22,2,38,2,39],[22,4,18,2,19],[26,4,14,2,15]],
    [[30,2,116],[22,3,36,2,37],[20,4,16,4,17],[24,4,12,4,13]],
    [[18,2,68,2,69],[26,4,43,1,44],[24,6,19,2,20],[28,6,15,2,16]],
    [[20,4,81],[30,1,50,4,51],[28,4,22,4,23],[24,3,12,8,13]],
    [[24,2,92,2,93],[22,6,36,2,37],[26,4,20,6,21],[28,7,14,4,15]],
    [[26,4,107],[22,8,37,1,38],[24,8,20,4,21],[22,12,11,4,12]],
    [[30,3,115,1,116],[24,4,40,5,41],[20,11,16,5,17],[24,11,12,5,13]],
    [[22,5,87,1,88],[24,5,41,5,42],[30,5,24,7,25],[24,11,12,7,13]],
    [[24,5,98,1,99],[28,7,45,3,46],[24,15,19,2,20],[30,3,15,13,16]],
    [[28,1,107,5,108],[28,10,46,1,47],[28,1,22,15,23],[28,2,14,17,15]],
    [[30,5,120,1,121],[26,9,43,4,44],[28,17,22,1,23],[28,2,14,19,15]],
    [[28,3,113,4,114],[26,3,44,11,45],[26,17,21,4,22],[26,9,13,16,14]],
    [[28,3,107,5,108],[26,3,41,13,42],[30,15,24,5,25],[28,15,15,10,16]],
    [[28,4,116,4,117],[26,17,42],[28,17,22,6,23],[30,19,16,6,17]],
    [[28,2,111,7,112],[28,17,46],[30,7,24,16,25],[24,34,13]],
    [[30,4,121,5,122],[28,4,47,14,48],[30,11,24,14,25],[30,16,15,14,16]],
    [[30,6,117,4,118],[28,6,45,14,46],[30,11,24,16,25],[30,30,16,2,17]],
    [[26,8,106,4,107],[28,8,47,13,48],[30,7,24,22,25],[30,22,15,13,16]],
    [[28,10,114,2,115],[28,19,46,4,47],[28,28,22,6,23],[30,33,16,4,17]],
    [[30,8,122,4,123],[28,22,45,3,46],[30,8,23,26,24],[30,12,15,28,16]],
    [[30,3,117,10,118],[28,3,45,23,46],[30,4,24,31,25],[30,11,15,31,16]],
    [[30,7,116,7,117],[28,21,45,7,46],[30,1,23,37,24],[30,19,15,26,16]],
    [[30,5,115,10,116],[28,19,47,10,48],[30,15,24,25,25],[30,23,15,25,16]],
    [[30,13,115,3,116],[28,2,46,29,47],[30,42,24,1,25],[30,23,15,28,16]],
    [[30,17,115],[28,10,46,23,47],[30,10,24,35,25],[30,19,15,35,16]],
    [[30,17,115,1,116],[28,14,46,21,47],[30,29,24,19,25],[30,11,15,46,16]],
    [[30,13,115,6,116],[28,14,46,23,47],[30,44,24,7,25],[30,59,16,1,17]],
    [[30,12,121,7,122],[28,12,47,26,48],[30,39,24,14,25],[30,22,15,41,16]],
    [[30,6,121,14,122],[28,6,47,34,48],[30,46,24,10,25],[30,2,15,64,16]],
    [[30,17,122,4,123],[28,29,46,14,47],[30,49,24,10,25],[30,24,15,46,16]],
    [[30,4,122,18,123],[28,13,46,32,47],[30,48,24,14,25],[30,42,15,32,16]],
    [[30,20,117,4,118],[28,40,47,7,48],[30,43,24,22,25],[30,10,15,67,16]],
    [[30,19,118,6,119],[28,18,47,31,48],[30,34,24,34,25],[30,20,15,61,16]]
  ];
  var ALIGN = [
    [],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],
    [6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],
    [6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],
    [6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],
    [6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],
    [6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],
    [6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]
  ];
  var EC_LEVEL = {L:0,M:1,Q:2,H:3};
  var FORMAT_MASK = 0x5412;
  var VER_INFO_GEN = 0x1f25;
  var FMT_GEN = 0x537;

  function getECInfo(v, level){ var e=ECC[v][EC_LEVEL[level]]; var groups=[]; for(var i=1;i<e.length;i+=2) groups.push({count:e[i],data:e[i+1]}); return {ecPerBlock:e[0], groups:groups}; }
  function totalDataCW(v,level){ var info=getECInfo(v,level); var t=0; for(var i=0;i<info.groups.length;i++) t+=info.groups[i].count*info.groups[i].data; return t; }
  function capBytes(v,level){ var total=totalDataCW(v,level)*8; var countBits=v<10?8:16; return Math.floor((total-4-countBits)/8); }
  function pickVersion(len,level){ for(var v=1;v<=40;v++) if(len<=capBytes(v,level)) return v; throw new Error("Text too long for QR code."); }

  function BitBuf(){ this.b=[]; }
  BitBuf.prototype.put=function(n,len){ for(var i=len-1;i>=0;i--) this.b.push((n>>i)&1); };
  BitBuf.prototype.putBytes=function(bytes){ for(var i=0;i<bytes.length;i++) this.put(bytes[i],8); };

  function utf8Bytes(str){
    if(typeof TextEncoder!=="undefined") return new TextEncoder().encode(str);
    var out=[]; for(var i=0;i<str.length;i++){ var c=str.charCodeAt(i);
      if(c<128) out.push(c);
      else if(c<2048) out.push(192|(c>>6),128|(c&63));
      else if(c>=0xD800&&c<=0xDBFF){ var c2=str.charCodeAt(++i); var cp=((c-0xD800)<<10)+(c2-0xDC00)+0x10000; out.push(240|(cp>>18),128|((cp>>12)&63),128|((cp>>6)&63),128|(cp&63)); }
      else out.push(224|(c>>12),128|((c>>6)&63),128|(c&63));
    } return new Uint8Array(out);
  }

  function encodeData(text, version, level){
    var bytes=utf8Bytes(text);
    if(bytes.length>capBytes(version,level)) throw new Error("Text too long for this QR size.");
    var bb=new BitBuf();
    bb.put(4,4);
    bb.put(bytes.length, version<10?8:16);
    bb.putBytes(bytes);
    var totalBits=totalDataCW(version,level)*8;
    var term=Math.min(4,totalBits-bb.b.length); bb.put(0,term);
    while(bb.b.length%8!==0) bb.b.push(0);
    var pad=[0xec,0x11], p=0;
    while(bb.b.length<totalBits){ bb.put(pad[p%2],8); p++; }
    var out=new Uint8Array(totalBits/8);
    for(var i=0;i<out.length;i++){ var v=0; for(var j=0;j<8;j++) v=(v<<1)|bb.b[i*8+j]; out[i]=v; }
    return out;
  }

  function interleave(dataBytes, version, level){
    var info=getECInfo(version,level);
    var blocks=[]; var off=0;
    for(var g=0;g<info.groups.length;g++){
      for(var i=0;i<info.groups[g].count;i++){
        var d=dataBytes.slice(off, off+info.groups[g].data); off+=info.groups[g].data;
        blocks.push({data:d, ec:rsEncode(d,info.ecPerBlock)});
      }
    }
    var res=[]; var maxD=0; for(var i=0;i<blocks.length;i++) if(blocks[i].data.length>maxD) maxD=blocks[i].data.length;
    for(var i=0;i<maxD;i++) for(var b=0;b<blocks.length;b++) if(i<blocks[b].data.length) res.push(blocks[b].data[i]);
    for(var i=0;i<info.ecPerBlock;i++) for(var b=0;b<blocks.length;b++) res.push(blocks[b].ec[i]);
    // remainder bits
    var rem=[0,7,7,7,7,7,0,0,0,0,0,0,0,3,3,3,3,3,3,3,4,4,4,4,4,4,4,3,3,3,3,3,3,3,0,0,0,0,0,0][version] || 0;
    return {bits:bytesToBits(new Uint8Array(res)), remainder:rem};
  }
  function bytesToBits(bytes){ var bits=[]; for(var i=0;i<bytes.length;i++) for(var j=7;j>=0;j--) bits.push((bytes[i]>>j)&1); return bits; }

  function Matrix(size){
    this.size=size;
    this.modules=[]; this.reserved=[];
    for(var r=0;r<size;r++){ this.modules[r]=[]; this.reserved[r]=[]; for(var c=0;c<size;c++){ this.modules[r][c]=null; this.reserved[r][c]=false; } }
  }
  Matrix.prototype.set=function(r,c,v,reserve){ if(r<0||c<0||r>=this.size||c>=this.size) return; this.modules[r][c]=!!v; if(reserve) this.reserved[r][c]=true; };
  Matrix.prototype.get=function(r,c){ return this.modules[r][c]; };
  Matrix.prototype.isReserved=function(r,c){ return this.reserved[r][c]; };

  function placeFinder(m, row, col){
    for(var r=-1;r<=7;r++) for(var c=-1;c<=7;c++){
      var rr=row+r, cc=col+c; if(rr<0||cc<0||rr>=m.size||cc>=m.size) continue;
      var on = (r>=0&&r<=6&&(c===0||c===6)) || (c>=0&&c<=6&&(r===0||r===6)) || (r>=2&&r<=4&&c>=2&&c<=4);
      m.set(rr,cc,on,true);
    }
  }
  function placeAlign(m, row, col){
    for(var r=-2;r<=2;r++) for(var c=-2;c<=2;c++){
      var on = Math.abs(r)===2 || Math.abs(c)===2 || (r===0&&c===0);
      m.set(row+r,col+c,on,true);
    }
  }
  function placeTiming(m){
    for(var i=8;i<m.size-8;i++){
      var on = (i%2===0);
      if(!m.reserved[6][i]) m.set(6,i,on,true);
      if(!m.reserved[i][6]) m.set(i,6,on,true);
    }
  }
  function placeDark(m, version){ m.set(version*4+9, 8, true, true); }

  function placeFormatReserve(m){
    for(var i=0;i<=8;i++){
      if(i!==6) { if(!m.reserved[8][i]) m.set(8,i,false,true); if(!m.reserved[i][8]) m.set(i,8,false,true); }
    }
    for(var i=m.size-8;i<m.size;i++){
      if(!m.reserved[8][i]) m.set(8,i,false,true);
      if(!m.reserved[i][8]) m.set(i,8,false,true);
    }
    m.set(8,8,false,true);
  }

  function bchDigit(data){ var digit=0; while(data!==0){ digit++; data>>>=1; } return digit; }
  function bchEncode(data, poly){
    var msb = bchDigit(poly)-1;
    var d = data << msb;
    while(bchDigit(d) >= bchDigit(poly)) d ^= poly << (bchDigit(d)-bchDigit(poly));
    return ((data << msb) | d);
  }

  function placeFormat(m, level, mask){
    var bits = {L:1,M:0,Q:3,H:2}[level];
    var data = (bits<<3) | mask;
    var fmt = bchEncode(data, FMT_GEN) ^ FORMAT_MASK;
    // copy 1: around top-left
    var a = [
      [8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]
    ];
    for(var i=0;i<15;i++){
      var bit = ((fmt >> (14-i)) & 1) === 1;
      var p=a[i]; m.modules[p[0]][p[1]] = bit; m.reserved[p[0]][p[1]] = true;
    }
    // copy 2: bottom-left column and top-right row
    var b = [
      [m.size-1,8],[m.size-2,8],[m.size-3,8],[m.size-4,8],[m.size-5,8],[m.size-6,8],[m.size-7,8],
      [8,m.size-8],[8,m.size-7],[8,m.size-6],[8,m.size-5],[8,m.size-4],[8,m.size-3],[8,m.size-2],[8,m.size-1]
    ];
    for(var i=0;i<15;i++){
      var bit = ((fmt >> (14-i)) & 1) === 1;
      var p=b[i]; m.modules[p[0]][p[1]] = bit; m.reserved[p[0]][p[1]] = true;
    }
  }

  function placeVersion(m, version){
    if(version < 7) return;
    var info = bchEncode(version, VER_INFO_GEN, 12);
    for(var i=0;i<18;i++){
      var bit = ((info >> i) & 1) === 1;
      var r = Math.floor(i/3);
      var c = i%3 + m.size - 11;
      m.modules[r][c]=bit; m.reserved[r][c]=true;
      m.modules[c][r]=bit; m.reserved[c][r]=true;
    }
  }

  function placeData(m, dataBits, remainder){
    var size=m.size; var bitIndex=0; var dirUp=true;
    for(var col=size-1; col>0; col-=2){
      if(col===6) col--; // skip timing column
      for(var i=0;i<size;i++){
        var row = dirUp ? (size-1-i) : i;
        for(var k=0;k<2;k++){
          var cc = col-k;
          if(m.isReserved(row,cc)) continue;
          var bit = false;
          if(bitIndex < dataBits.length){ bit = dataBits[bitIndex]===1; bitIndex++; }
          m.modules[row][cc]=bit;
        }
      }
      dirUp = !dirUp;
    }
  }

  function maskBit(mask, r, c){
    switch(mask){
      case 0: return (r+c)%2===0;
      case 1: return r%2===0;
      case 2: return c%3===0;
      case 3: return (r+c)%3===0;
      case 4: return (Math.floor(r/2)+Math.floor(c/3))%2===0;
      case 5: return ((r*c)%2)+((r*c)%3)===0;
      case 6: return (((r*c)%2)+((r*c)%3))%2===0;
      case 7: return (((r+c)%2)+((r*c)%3))%2===0;
    }
    return false;
  }

  function applyMask(m, mask){
    var out = new Matrix(m.size);
    // copy
    for(var r=0;r<m.size;r++) for(var c=0;c<m.size;c++){ out.modules[r][c]=m.modules[r][c]; out.reserved[r][c]=m.reserved[r][c]; }
    for(var r=0;r<m.size;r++) for(var c=0;c<m.size;c++){
      if(out.reserved[r][c]) continue;
      if(maskBit(mask,r,c)) out.modules[r][c]=!out.modules[r][c];
    }
    return out;
  }

  function penalty(m){
    var size=m.size; var score=0;
    // rule 1: runs
    for(var r=0;r<size;r++){
      var run=1; for(var c=1;c<size;c++){ if(m.modules[r][c]===m.modules[r][c-1]){ run++; if(run===5) score+=3; else if(run>5) score+=1; } else run=1; }
    }
    for(var c=0;c<size;c++){
      var run=1; for(var r=1;r<size;r++){ if(m.modules[r][c]===m.modules[r-1][c]){ run++; if(run===5) score+=3; else if(run>5) score+=1; } else run=1; }
    }
    // rule 2: 2x2 blocks
    for(var r=0;r<size-1;r++) for(var c=0;c<size-1;c++){
      var v=m.modules[r][c]; if(v===m.modules[r][c+1]&&v===m.modules[r+1][c]&&v===m.modules[r+1][c+1]) score+=3;
    }
    // rule 3: finder-like patterns
    function hasPattern(line){
      var s=""; for(var i=0;i<line.length;i++) s+=line[i]?"1":"0";
      var p1="10111010000", p2="00001011101";
      var count=0; for(var i=0;i<=s.length-11;i++){ var sub=s.substr(i,11); if(sub===p1||sub===p2) count++; } return count;
    }
    for(var r=0;r<size;r++){ score += hasPattern(m.modules[r]) * 40; }
    for(var c=0;c<size;c++){ var col=[]; for(var r=0;r<size;r++) col.push(m.modules[r][c]); score += hasPattern(col)*40; }
    // rule 4: dark ratio
    var dark=0; for(var r=0;r<size;r++) for(var c=0;c<size;c++) if(m.modules[r][c]) dark++;
    var total=size*size; var pct=(dark*100)/total;
    var prev5=Math.floor(pct/5)*5; var next5=prev5+5;
    score += Math.min(Math.abs(prev5-50)/5, Math.abs(next5-50)/5) * 10;
    return score;
  }

  function buildMatrix(text, opts){
    opts = opts || {};
    var level = opts.ecc || "M";
    if(!EC_LEVEL.hasOwnProperty(level)) throw new Error("Invalid ECC level");
    var bytes = utf8Bytes(text);
    var version = opts.version || pickVersion(bytes.length, level);
    if(version<1||version>40) throw new Error("Invalid QR version");
    if(bytes.length > capBytes(version, level)) throw new Error("Text too long for selected QR version.");

    var dataBytes = encodeData(text, version, level);
    var inter = interleave(dataBytes, version, level);

    var size = version*4 + 17;
    var m = new Matrix(size);

    // finders + separators
    placeFinder(m,0,0); placeFinder(m,0,size-7); placeFinder(m,size-7,0);
    // alignment
    var apos = ALIGN[version];
    for(var i=0;i<apos.length;i++) for(var j=0;j<apos.length;j++){
      var r=apos[i], c=apos[j];
      if(m.reserved[r][c]) continue;
      placeAlign(m,r,c);
    }
    placeTiming(m);
    placeDark(m, version);
    placeFormatReserve(m);
    placeVersion(m, version);
    placeData(m, inter.bits, inter.remainder);

    // choose mask
    var best=null, bestScore=Infinity, bestMask=0;
    var mask = (typeof opts.mask === "number") ? opts.mask : -1;
    var start = mask>=0?mask:0;
    var end = mask>=0?mask:7;
    for(var k=start;k<=end;k++){
      var masked = applyMask(m,k);
      placeFormat(masked, level, k);
      // version already placed
      var s = penalty(masked);
      if(s < bestScore){ bestScore=s; best=masked; bestMask=k; }
    }
    best.version = version;
    best.level = level;
    best.mask = bestMask;
    best.size = size;
    return best;
  }

  function toCanvas(matrix, opts){
    opts = opts || {};
    var size = matrix.size;
    var cell = opts.scale || 4;
    var margin = (opts.margin != null) ? opts.margin : 4;
    var dark = opts.dark || "#000000";
    var light = opts.light || "#ffffff";
    var canvas = document.createElement("canvas");
    var dim = (size + margin*2) * cell;
    canvas.width = dim; canvas.height = dim;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = light;
    ctx.fillRect(0,0,dim,dim);
    ctx.fillStyle = dark;
    for(var r=0;r<size;r++) for(var c=0;c<size;c++){
      if(matrix.modules[r][c]) ctx.fillRect((c+margin)*cell, (r+margin)*cell, cell, cell);
    }
    return canvas;
  }

  function toDataURL(text, opts){ return toCanvas(buildMatrix(text, opts), opts).toDataURL("image/png"); }

  return { encode: buildMatrix, toCanvas: toCanvas, toDataURL: toDataURL, _capBytes: capBytes };
});
