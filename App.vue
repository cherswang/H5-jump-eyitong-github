<script>
	export default {
		// 全局共享数据
		globalData: {
			isDev: true,
			baseUrl: "",
			imgUrl: "",
		},
		onLaunch: function(options) {
			console.log("App Launch");
			console.log("App launch入参",options);
			
			// 设置环境URL
			this.globalData.baseUrl = this.globalData.isDev ?
				"https://test-eyt.xibai365.com" :
				"https://eyt.xibai365.com";
			
			this.globalData.imgUrl = this.globalData.isDev ?
				"http://test-eyt.xibai365.com/eyt_image/static" :
				"https://eyt.xibai365.com/downlod_img/static";
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	/*每个页面公共css */
</style>
