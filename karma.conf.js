module.exports = function(config) {
    config.set({
        frameworks: ['jasmine'],
        files: [
            'src/app/app.component.spec.ts'
        ],
        preprocessors: {
            'src/app/app.component.spec.ts': ['webpack']
        },
        reporters: ['progress'],
        port: 9876,
        colors: true,
        logLevel: config.LOG_INFO,
        autoWatch: true,
        browsers: ['Chrome'],
        singleRun: false,
        concurrency: Infinity
    });
};