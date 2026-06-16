export const vertexShaderSource = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;

uniform mat4 uModelView;
uniform mat4 uProjection;
uniform mat3 uNormalMatrix;

out vec3 vNormal;
out vec3 vColor;
out vec3 vPosition;

void main() {
  vec4 mvPosition = uModelView * vec4(aPosition, 1.0);
  vPosition = mvPosition.xyz;
  vNormal = normalize(uNormalMatrix * aNormal);
  vColor = aColor;
  gl_Position = uProjection * mvPosition;
}
`;

export const fragmentShaderSource = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vColor;
in vec3 vPosition;

uniform vec3 uLightDir;
uniform vec3 uViewPos;
uniform float uAmbient;
uniform float uDiffuse;
uniform float uSpecular;
uniform float uShininess;
uniform bool uWireframe;

out vec4 fragColor;

void main() {
  if (uWireframe) {
    fragColor = vec4(vColor, 1.0);
    return;
  }

  vec3 normal = normalize(vNormal);
  vec3 lightDir = normalize(uLightDir);
  vec3 viewDir = normalize(uViewPos - vPosition);
  vec3 halfDir = normalize(lightDir + viewDir);

  float diff = max(dot(normal, lightDir), 0.0);
  float spec = pow(max(dot(normal, halfDir), 0.0), uShininess);

  vec3 ambientColor = uAmbient * vColor;
  vec3 diffuseColor = uDiffuse * diff * vColor;
  vec3 specularColor = uSpecular * spec * vec3(1.0);

  fragColor = vec4(ambientColor + diffuseColor + specularColor, 1.0);
}
`;

export const contourVertexShaderSource = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;

uniform mat4 uModelView;
uniform mat4 uProjection;

void main() {
  gl_Position = uProjection * uModelView * vec4(aPosition, 1.0);
}
`;

export const contourFragmentShaderSource = `#version 300 es
precision highp float;

uniform vec4 uLineColor;

out vec4 fragColor;

void main() {
  fragColor = uLineColor;
}
`;
