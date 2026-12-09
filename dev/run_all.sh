#!/bin/sh
# v649: compile tt.jsx and run every suite (requires npm i in this folder)
node build.js tt.jsx tt.compiled.js
for t in tests.js tests2.js tests3.js tests5.js tests6.js tests7.js tests8.js tests9.js tests10.js tests11.js tests12.js tests13.js tests14.js tests15.js tests16.js tests17.js tests18.js tests19.js tests20.js tests21.js tests22.js tests23.js tests24.js tests25.js tests26.js tests27.js tests28.js tests29.js tests30.js tests31.js tests32.js tests33.js tests34.js tests35.js tests36.js tests37.js tests38.js tests39.js tests40.js tests42.js tests43.js tests44.js tests45.js tests46.js tests47.js tests48.js tests49.js tests50.js tests51.js tests52.js tests53.js tests54.js tests55.js tests56.js tests57.js tests58.js tests59.js tests60.js tests61.js tests62.js tests63.js tests64.js tests65.js tests66.js tests67.js tests68.js tests69.js tests70.js tests71.js tests72.js tests73.js tests74.js tests75.js tests76.js tests77.js tests78.js tests80.js tests81.js tests82.js tests83.js tests84.js tests85.js tests86.js tests87.js tests88.js tests89.js tests90.js tests91.js tests92.js tests93.js tests94.js tests95.js tests96.js tests97.js tests98.js tests99.js tests100.js tests101.js tests102.js tests103.js tests104.js tests105.js tests106.js tests107.js tests108.js tests109.js tests110.js tests111.js tests112.js tests113.js tests114.js tests115.js tests116.js tests117.js tests118.js tests119.js tests120.js tests121.js tests123.js tests124.js tests125.js tests126.js tests127.js tests128.js tests129.js tests130.js; do
  echo "== $t"; node $t 2>&1 | grep -E "^FAIL|passed|FAILED|TOTALS" | tail -3
done
# regress.js retired (retired/regress.js)
node render_test.js | tail -1
node sim_live.js > v673-simulated-live-path.txt && tail -1 v673-simulated-live-path.txt
