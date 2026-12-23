const api = process.env.API_URL || "http://127.0.0.1:4000";
export default {
  experimental:{ optimizePackageImports:['@fluentui/react-components','@fluentui/react-icons'] },
  async rewrites() {return [{source:'/v1/:path*',destination:api+'/v1/:path*'}]}
}
